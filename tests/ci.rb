# Run the actual workflow commands with a recording npm function, without installing browsers.
require "json"
require "open3"
require "yaml"
require "tempfile"

def workflow(name)
  YAML.safe_load(File.read(".github/workflows/#{name}.yml"), aliases: true)
end

def bash(script, env = {})
  out, err, status = Open3.capture3({ "PATH" => ENV.fetch("PATH") }.merge(env),
                                   "bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", script,
                                   unsetenv_others: true)
  [status.success?, out, err]
end

def check_entry(command, env)
  dir = command.split("/")[2]
  Dir["site/cases/#{dir}/*.spec.ts"].each do |file|
    File.read(file).scan(/process\.env\.(\w+_INTEGRATED)/).flatten.each do |key|
      raise "#{dir} needs #{key}=1 to use the site" unless env[key] == "1"
    end
  end
  config = File.read("site/cases/#{dir}/playwright.config.ts")
  external = config[/webServer:\s*process\.env\.(\w+)/, 1]
  raise "#{dir} expects an external server" if external && env.key?(external)
end

def commands(job, runner, probe)
  step = job.fetch("steps").find { |s| s["run"]&.include?("#{runner}.config.ts") }
  env = job.fetch("env", {}).merge(step.fetch("env", {}))
  script = <<~'BASH' + step.fetch("run")
    npm() { printf '%s\n' "$*"; [[ "$*" != "$BLOCK" ]]; }
  BASH
  ok, out, err = bash(script, env)
  raise err unless ok
  calls = out.lines.map(&:chomp)
  raise "Empty #{runner} shard" if calls.empty?
  return calls unless probe
  calls.each_with_index do |command, i|
    result, log = bash(script, env.merge("BLOCK" => command))
    raise "Failure ignored: #{command}" if result || log.lines.map(&:chomp) != calls.take(i + 1)
    check_entry(command, env) if runner == "playwright"
  end
  calls
end

class InventoryError < StandardError; end

def inventory(jobs, runner, probe: true)
  browser = runner == "playwright"
  expected = Dir["site/cases/*/"].map do |directory|
    # Linear runs in the root suite. Stack AI and ChatGPT import locale tests there.
    next if !browser && %w[linear chatgpt stack-ai].include?(File.basename(directory))
    path = "#{directory}#{runner}.config.ts"
    raise "Missing #{path}" unless File.file?(path)
    browser ? "run e2e -- --config #{path} --workers=1" : "run coverage -- --config #{path} --maxWorkers=2"
  end.compact.sort
  calls = jobs.flat_map { |job| commands(job, runner, probe) }
  return if calls.sort == expected
  duplicates = calls.select { |cmd| calls.count(cmd) > 1 }.uniq
  raise InventoryError, "#{runner}: missing #{expected - calls}, extra #{calls - expected}, repeated #{duplicates}"
end

ci = workflow("pr-ci")
jobs = ci.fetch("jobs")
inventory([jobs.fetch("project")], "vitest")
shards = %w[cases_1 cases_2 cases_3].map { |id| jobs.fetch(id) }
raise "Missing port guard tests" unless jobs.fetch("project").fetch("steps").any? { |step| step["run"] == "node --test tests/ci-ports.test.mjs" }
loop_tests = jobs.fetch("project").fetch("steps").find { |step| step["working-directory"] == "skills/limo-loop" }
raise "Missing offline loop verification" unless loop_tests &&
  loop_tests["run"] == "PYTHONPATH=scripts python3 -B -m unittest discover -s tests" &&
  !loop_tests.key?("if") && !loop_tests["continue-on-error"]
shards.each do |job|
  steps = job.fetch("steps")
  preflight = steps.index { |step| step["run"] == "node scripts/check-ci-ports.mjs" }
  suites = steps.index { |step| step["run"]&.include?("playwright.config.ts") }
  raise "Missing or late case port preflight" unless preflight && suites && preflight < suites
end
inventory(shards, "playwright")
# Re-run the real shard commands with an omitted case and a cross-shard duplicate.
names = shards.first.fetch("env").fetch("CASE_DIRS").split
[names.drop(1), names + shards.last["env"]["CASE_DIRS"].split.take(1)].each do |changed|
  bad = shards.first.merge("env" => shards.first["env"].merge("CASE_DIRS" => changed.join(" ")))
  begin
    inventory([bad, *shards.drop(1)], "playwright", probe: false)
  rescue InventoryError
    next
  end
  raise "Invalid shard accepted: #{changed}"
end
puts "Coverage and browser inventories match. Omissions, duplicates and failed suites rejected."

gate = jobs.fetch("check")
ids = %w[project cases_1 cases_2 cases_3]
raise "Wrong release gate" unless gate["name"] == "PR quality checks" && gate["needs"] == ids &&
  gate["if"] == "always()" && gate["permissions"] == {} && ci["permissions"] == { "contents" => "read" }
pages = workflow("pages").fetch("jobs")
raise "Pages bypass" unless pages.dig("verify", "uses") == "./.github/workflows/pr-ci.yml" &&
  pages.dig("build", "needs") == "verify" && pages.dig("deploy", "needs") == "build"

sha = IO.popen(%w[git rev-parse HEAD], &:read).strip
tree = IO.popen(%w[git rev-parse HEAD^{tree}], &:read).strip
needs = {}
ids.each do |id|
  job = jobs.fetch(id)
  steps = job.fetch("steps")
  candidate = steps.find_index { |s| s["id"] == "candidate" }
  install = steps.index { |s| s["run"] == "npm ci --ignore-scripts" }
  raise id unless job["timeout-minutes"] == 25 && candidate < install
  record = steps.fetch(candidate).fetch("run")
  values = Tempfile.create("ci-output", Dir.pwd) do |output|
    env = { "GITHUB_SHA" => sha, "GITHUB_OUTPUT" => output.path }
    raise id if bash(record, env.merge("GITHUB_SHA" => "0" * 40)).first || !output.size.zero?
    ok, _, err = bash(record, env)
    raise err unless ok
    output.read.scan(/^(sha|tree)=(\w+)$/).to_h
  end
  raise "#{id} #{values}" unless values == { "sha" => sha, "tree" => tree }
  values.each_key do |key|
    raise "#{id} output #{key}" unless job.dig("outputs", key) == "${{ steps.candidate.outputs.#{key} }}"
  end
  needs[id] = { "result" => "success", "outputs" => values }
end

verify = gate.fetch("steps").first
raise "Missing dependencies" unless verify.dig("env", "CHECKS") == '${{ toJSON(needs) }}'
accept = lambda do |data, event = sha|
  bash(verify.fetch("run"), "CHECKS" => JSON.generate(data), "GITHUB_SHA" => event).first
end
raise "Valid results rejected" unless accept.call(needs)
empty = needs.transform_values { |job| job.merge("outputs" => { "sha" => sha, "tree" => "" }) }
raise "All trees empty" if accept.call(empty)
raise "Wrong event" if accept.call(needs, "0" * 40) || accept.call(needs, "")
needs.each do |id, job|
  raise "Missing #{id}" if accept.call(needs.reject { |key, _| key == id })
  %w[failure skipped cancelled].each do |status|
    raise "#{id} #{status}" if accept.call(needs.merge(id => job.merge("result" => status)))
  end
  %w[sha tree].product(["", "0" * 40]).each do |key, value|
    changed = job.merge("outputs" => job["outputs"].merge(key => value))
    raise "#{id} #{key}" if accept.call(needs.merge(id => changed))
  end
end
puts "Verified four candidate records, required check and Pages dependencies"
