"use client"

import { clsx } from "clsx"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox, Select, type ChoiceOption } from "../controls/choices.js"
import { Field, Input, Textarea } from "../controls/fields.js"
import { OneTimeCode } from "../controls/OneTimeCode.js"
import { Alert } from "../controls/status.js"
import { CopyButton } from "../foundations/content.js"
import { Form } from "../foundations/form.js"
import { PasswordField } from "../foundations/inputs.js"
import { Dialog, type DialogProps } from "../overlays/surfaces.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  signIn: "Sign in",
  signInFailed: "Could not sign in. Check the details and try again.",
  signedIn: "Signed in.",
  email: "Email",
  password: "Password",
  forgot: "Forgot password?",
  visibility: "Show password",
  create: "Create account",
  createFailed: "Could not create the account. Try again.",
  created: "Account created.",
  name: "Name",
  nameRequired: "Enter a name.",
  recover: "Recover password",
  sendRecovery: "Send recovery link",
  recoverFailed: "The request could not be sent. Try again.",
  recoverSuccess: "If an account matches the email, a recovery link will be sent.",
  twoFactor: "Two-factor setup",
  verify: "Verify code",
  twoFactorSuccess: "Two-factor authentication is enabled.",
  twoFactorFailed: "The code could not be verified. Try a fresh code.",
  setupKey: "Authenticator setup key",
  code: "Verification code",
  profile: "Profile settings",
  saveProfile: "Save profile",
  profileFailed: "Profile changes could not be saved. Try again.",
  profileSuccess: "Profile saved.",
  displayName: "Display name",
  bio: "Bio",
  permissions: "Permissions",
  permission: "Permission",
  separator: ": ",
  viewer: "Viewer",
  editor: "Editor",
  share: "Share",
  copyLink: "Copy link",
  invite: "Invite someone",
  sendInvite: "Send invitation",
  invited: "Invitation sent.",
  inviteFailed: "The invitation could not be sent. Try again.",
  inviteEmail: "Invite by email",
  access: "Access level",
}
const messages = {
  en,
  "zh-CN": {
    signIn: "登录",
    signInFailed: "无法登录。请核对信息后重试。",
    signedIn: "已登录。",
    email: "电子邮箱",
    password: "密码",
    forgot: "忘记密码？",
    visibility: "显示密码",
    create: "创建账户",
    createFailed: "无法创建账户，请重试。",
    created: "账户已创建。",
    name: "姓名",
    nameRequired: "请输入姓名。",
    recover: "找回密码",
    sendRecovery: "发送恢复链接",
    recoverFailed: "无法发送请求，请重试。",
    recoverSuccess: "如果该邮箱匹配账户，将发送恢复链接。",
    twoFactor: "设置双重身份验证",
    verify: "验证码验证",
    twoFactorSuccess: "已启用双重身份验证。",
    twoFactorFailed: "无法验证此验证码，请使用新的验证码。",
    setupKey: "身份验证器设置密钥",
    code: "验证码",
    profile: "个人资料设置",
    saveProfile: "保存个人资料",
    profileFailed: "无法保存个人资料更改，请重试。",
    profileSuccess: "个人资料已保存。",
    displayName: "显示名称",
    bio: "个人简介",
    permissions: "权限",
    permission: "权限项",
    separator: "：",
    viewer: "查看者",
    editor: "编辑者",
    share: "分享",
    copyLink: "复制链接",
    invite: "邀请成员",
    sendInvite: "发送邀请",
    invited: "已发送邀请。",
    inviteFailed: "无法发送邀请，请重试。",
    inviteEmail: "通过电子邮箱邀请",
    access: "访问权限",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const templates = {
  en: {
    min: (length: number) => "Use at least " + length + " characters.",
    share: (name: string) => "Share " + name,
  },
  "zh-CN": {
    min: (length: number) => `请使用至少 ${length} 个字符。`,
    share: (name: string) => "分享 " + name,
  },
} satisfies Record<LimoLocale, { min: (length: number) => string; share: (name: string) => string }>

type ActionResult = void | boolean | Promise<void | boolean>

interface AccountFormProps {
  label: string
  submitLabel: string
  onAction: (data: FormData) => ActionResult
  failure: ReactNode
  success: ReactNode
  terminal?: boolean
  children: ReactNode
}

function AccountForm({
  label,
  submitLabel,
  onAction,
  failure,
  success,
  terminal,
  children,
}: AccountFormProps) {
  // The host callback is the only submission target. Block native form submissions before hydration.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const lock = useRef(false)
  const [state, setState] = useState<"idle" | "pending" | "error" | "complete">("idle")

  async function submit(data: FormData) {
    if (lock.current) return
    lock.current = true
    setState("pending")
    try {
      const accepted = await onAction(data)
      setState(accepted === false ? "error" : "complete")
    } catch {
      setState("error")
    } finally {
      lock.current = false
    }
  }

  const form = (
    <Form
      method="post"
      aria-label={label}
      aria-busy={state === "pending" || undefined}
      onSubmit={(event) => {
        event.preventDefault()
        if (!event.currentTarget.reportValidity()) return
        void submit(new FormData(event.currentTarget))
      }}
    >
      <fieldset
        className="limo-account-fields"
        disabled={!hydrated || state === "pending"}
        onChange={() => {
          if (state !== "pending") setState("idle")
        }}
      >
        {children}
      </fieldset>
      {state === "error" && <Alert tone="danger">{failure}</Alert>}
      {state === "complete" && <Alert tone="success">{success}</Alert>}
      <Button type="submit" disabled={!hydrated} loading={state === "pending"}>
        {submitLabel}
      </Button>
    </Form>
  )

  if (!terminal) return form
  return (
    <AdaptiveHeight className="limo-account-result">
      {state === "complete" ? <Alert tone="success">{success}</Alert> : form}
    </AdaptiveHeight>
  )
}

function formValue(form: FormData, name: string) {
  return String(form.get(name) ?? "")
}

export interface SignInValues {
  email: string
  password: string
}

export interface SignInProps {
  onSubmit: (values: SignInValues) => ActionResult
  onForgotPassword?: () => void
  defaultEmail?: string
  failureMessage?: ReactNode
}

export function SignIn({ onSubmit, onForgotPassword, defaultEmail, failureMessage }: SignInProps) {
  const { locale } = useLimoLocale()
  const words = messages[locale]
  return (
    <AccountForm
      label={words.signIn}
      submitLabel={words.signIn}
      failure={failureMessage === undefined ? words.signInFailed : failureMessage}
      success={words.signedIn}
      onAction={(data) =>
        onSubmit({ email: formValue(data, "email"), password: formValue(data, "password") })
      }
    >
      <Field label={words.email} name="email">
        <Input type="email" autoComplete="username" defaultValue={defaultEmail} required />
      </Field>
      <Field label={words.password} name="password">
        <PasswordField visibilityLabel={words.visibility} required />
      </Field>
      {onForgotPassword && (
        <Button variant="ghost" onClick={onForgotPassword}>
          {words.forgot}
        </Button>
      )}
    </AccountForm>
  )
}

export interface SignUpValues extends SignInValues {
  name: string
  acceptedTerms: boolean
}

export interface SignUpProps {
  onSubmit: (values: SignUpValues) => ActionResult
  terms?: ReactNode
  minPasswordLength?: number
  failureMessage?: ReactNode
}

export function SignUp({ onSubmit, terms, minPasswordLength = 8, failureMessage }: SignUpProps) {
  const { locale } = useLimoLocale()
  const words = messages[locale]
  return (
    <AccountForm
      label={words.create}
      submitLabel={words.create}
      failure={failureMessage === undefined ? words.createFailed : failureMessage}
      success={words.created}
      onAction={(data) =>
        onSubmit({
          name: formValue(data, "name").trim(),
          email: formValue(data, "email"),
          password: formValue(data, "password"),
          acceptedTerms: data.has("terms"),
        })
      }
    >
      <Field
        label={words.name}
        name="name"
        validate={(name) => (String(name ?? "").trim() ? null : words.nameRequired)}
      >
        <Input autoComplete="name" required />
      </Field>
      <Field label={words.email} name="email">
        <Input type="email" autoComplete="email" required />
      </Field>
      <Field
        label={words.password}
        name="password"
        description={minPasswordLength > 0 ? templates[locale].min(minPasswordLength) : undefined}
      >
        <PasswordField
          visibilityLabel={words.visibility}
          autoComplete="new-password"
          minLength={minPasswordLength}
          required
        />
      </Field>
      {terms != null && (
        <label className="limo-account-consent">
          <input type="checkbox" name="terms" required />
          {terms}
        </label>
      )}
    </AccountForm>
  )
}

export interface PasswordRecoveryProps {
  onRequest: (email: string) => ActionResult
  defaultEmail?: string
}

export function PasswordRecovery({ onRequest, defaultEmail }: PasswordRecoveryProps) {
  const { locale } = useLimoLocale()
  const words = messages[locale]
  return (
    <AccountForm
      label={words.recover}
      submitLabel={words.sendRecovery}
      failure={words.recoverFailed}
      success={words.recoverSuccess}
      onAction={(data) => onRequest(formValue(data, "email"))}
      terminal
    >
      <Field label={words.email} name="email">
        <Input type="email" autoComplete="email" defaultValue={defaultEmail} required />
      </Field>
    </AccountForm>
  )
}

export interface TwoFactorSetupProps {
  setupKey: string
  qrCode?: ReactNode
  onVerify: (code: string) => ActionResult
  codeLength?: number
}

export function TwoFactorSetup({ setupKey, qrCode, onVerify, codeLength = 6 }: TwoFactorSetupProps) {
  const { locale } = useLimoLocale()
  const words = messages[locale]
  const id = useId()
  return (
    <AccountForm
      label={words.twoFactor}
      submitLabel={words.verify}
      onAction={(data) => onVerify(formValue(data, "code"))}
      success={words.twoFactorSuccess}
      failure={words.twoFactorFailed}
      terminal
    >
      {qrCode}
      <div className="limo-setup-key">
        {words.setupKey} <code>{setupKey}</code>
      </div>
      <label className="limo-field" htmlFor={id}>
        {words.code}
        <OneTimeCode id={id} name="code" length={codeLength} required />
      </label>
    </AccountForm>
  )
}

export interface ProfileValues {
  name: string
  email: string
  bio: string
}

export interface ProfileSettingsProps {
  defaultValues?: Partial<ProfileValues>
  onSave: (values: ProfileValues) => ActionResult
}

export function ProfileSettings({ defaultValues, onSave }: ProfileSettingsProps) {
  const { locale } = useLimoLocale()
  const words = messages[locale]
  return (
    <AccountForm
      label={words.profile}
      submitLabel={words.saveProfile}
      failure={words.profileFailed}
      success={words.profileSuccess}
      onAction={(data) =>
        onSave({
          name: formValue(data, "name").trim(),
          email: formValue(data, "email"),
          bio: formValue(data, "bio"),
        })
      }
    >
      <Field
        name="name"
        label={words.displayName}
        validate={(name) => (String(name ?? "").trim() ? null : words.nameRequired)}
      >
        <Input autoComplete="name" defaultValue={defaultValues?.name} required />
      </Field>
      <Field name="email" label={words.email}>
        <Input type="email" autoComplete="email" defaultValue={defaultValues?.email} required />
      </Field>
      <Field name="bio" label={words.bio}>
        <Textarea defaultValue={defaultValues?.bio} rows={2} maxLength={240} />
      </Field>
    </AccountForm>
  )
}

export interface PermissionEntry {
  id: string
  label: string
}

export interface PermissionGrant {
  roleId: string
  permissionId: string
  allowed: boolean
  locked?: boolean
}

export interface PermissionMatrixProps {
  roles: readonly PermissionEntry[]
  permissions: readonly PermissionEntry[]
  grants: readonly PermissionGrant[]
  onChange?: (roleId: string, permissionId: string, allowed: boolean) => void
  caption?: string
}

export function PermissionMatrix({ roles, permissions, grants, onChange, caption }: PermissionMatrixProps) {
  const { locale } = useLimoLocale()
  const words = messages[locale]
  return (
    <div
      className="limo-permission-scroll"
      role="region"
      aria-label={caption ?? words.permissions}
      tabIndex={0}
    >
      <table className="limo-permission-table">
        <caption>{caption ?? words.permissions}</caption>
        <thead>
          <tr>
            <th scope="col">{words.permission}</th>
            {roles.map((role) => (
              <th key={role.id} scope="col">
                {role.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {permissions.map((permission) => (
            <tr key={permission.id}>
              <th scope="row">{permission.label}</th>
              {roles.map((role) => {
                const grant = grants.find(
                  (item) => item.roleId === role.id && item.permissionId === permission.id,
                )
                return (
                  <td key={role.id}>
                    <Checkbox
                      aria-label={role.label + words.separator + permission.label}
                      checked={grant?.allowed ?? false}
                      disabled={grant?.locked || !onChange}
                      onCheckedChange={(checked) => onChange?.(role.id, permission.id, checked)}
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export interface ShareInvitation {
  email: string
  role: string
}

export interface ShareDialogProps extends Omit<DialogProps, "title" | "children" | "footer"> {
  resource: string
  shareUrl?: string
  onInvite?: (invitation: ShareInvitation) => ActionResult
  roles?: readonly ChoiceOption[]
  copy?: (text: string) => Promise<void>
}

export function ShareDialog({
  resource,
  shareUrl,
  onInvite,
  roles,
  copy,
  trigger,
  className,
  ...props
}: ShareDialogProps) {
  const { locale } = useLimoLocale()
  const words = messages[locale]
  const options = roles ?? [
    { value: "viewer", label: words.viewer },
    { value: "editor", label: words.editor },
  ]
  return (
    <Dialog
      {...props}
      title={templates[locale].share(resource)}
      trigger={trigger === undefined ? <Button variant="secondary">{words.share}</Button> : trigger}
      className={clsx("limo-share-dialog", className)}
      footer={
        shareUrl && (
          <CopyButton text={shareUrl} copy={copy}>
            {words.copyLink}
          </CopyButton>
        )
      }
    >
      {onInvite && (
        <AccountForm
          label={words.invite}
          submitLabel={words.sendInvite}
          success={words.invited}
          failure={words.inviteFailed}
          onAction={(data) => onInvite({ email: formValue(data, "email"), role: formValue(data, "role") })}
        >
          <Field name="email" label={words.inviteEmail}>
            <Input type="email" autoComplete="email" required />
          </Field>
          <Field name="role" label={words.access}>
            <Select
              options={options}
              defaultValue={options.find((role) => !role.disabled)?.value}
              required
            />
          </Field>
        </AccountForm>
      )}
    </Dialog>
  )
}
