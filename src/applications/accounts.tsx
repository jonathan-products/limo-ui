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

export function SignIn({
  onSubmit,
  onForgotPassword,
  defaultEmail,
  failureMessage = "Could not sign in. Check the details and try again.",
}: SignInProps) {
  return (
    <AccountForm
      label="Sign in"
      submitLabel="Sign in"
      failure={failureMessage}
      success="Signed in."
      onAction={(data) =>
        onSubmit({ email: formValue(data, "email"), password: formValue(data, "password") })
      }
    >
      <Field label="Email" name="email">
        <Input type="email" autoComplete="username" defaultValue={defaultEmail} required />
      </Field>
      <Field label="Password" name="password">
        <PasswordField required />
      </Field>
      {onForgotPassword && (
        <Button variant="ghost" onClick={onForgotPassword}>
          Forgot password?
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

export function SignUp({
  onSubmit,
  terms,
  minPasswordLength = 8,
  failureMessage = "Could not create the account. Try again.",
}: SignUpProps) {
  return (
    <AccountForm
      label="Create account"
      submitLabel="Create account"
      failure={failureMessage}
      success="Account created."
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
        label="Name"
        name="name"
        validate={(name) => (String(name ?? "").trim() ? null : "Enter a name.")}
      >
        <Input autoComplete="name" required />
      </Field>
      <Field label="Email" name="email">
        <Input type="email" autoComplete="email" required />
      </Field>
      <Field
        label="Password"
        name="password"
        description={
          minPasswordLength > 0 ? "Use at least " + minPasswordLength + " characters." : undefined
        }
      >
        <PasswordField autoComplete="new-password" minLength={minPasswordLength} required />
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
  return (
    <AccountForm
      label="Recover password"
      submitLabel="Send recovery link"
      failure="The request could not be sent. Try again."
      success="If an account matches the email, a recovery link will be sent."
      onAction={(data) => onRequest(formValue(data, "email"))}
      terminal
    >
      <Field label="Email" name="email">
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
  const id = useId()
  return (
    <AccountForm
      label="Two-factor setup"
      submitLabel="Verify code"
      onAction={(data) => onVerify(formValue(data, "code"))}
      success="Two-factor authentication is enabled."
      failure="The code could not be verified. Try a fresh code."
      terminal
    >
      {qrCode}
      <div className="limo-setup-key">
        Authenticator setup key <code>{setupKey}</code>
      </div>
      <label className="limo-field" htmlFor={id}>
        Verification code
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
  return (
    <AccountForm
      label="Profile settings"
      submitLabel="Save profile"
      failure="Profile changes could not be saved. Try again."
      success="Profile saved."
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
        label="Display name"
        validate={(name) => (String(name ?? "").trim() ? null : "Enter a name.")}
      >
        <Input autoComplete="name" defaultValue={defaultValues?.name} required />
      </Field>
      <Field name="email" label="Email">
        <Input type="email" autoComplete="email" defaultValue={defaultValues?.email} required />
      </Field>
      <Field name="bio" label="Bio">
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

export function PermissionMatrix({
  roles,
  permissions,
  grants,
  onChange,
  caption = "Permissions",
}: PermissionMatrixProps) {
  return (
    <div className="limo-permission-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="limo-permission-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Permission</th>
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
                      aria-label={role.label + ": " + permission.label}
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

const shareRoles = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
]

export function ShareDialog({
  resource,
  shareUrl,
  onInvite,
  roles = shareRoles,
  copy,
  trigger = <Button variant="secondary">Share</Button>,
  className,
  ...props
}: ShareDialogProps) {
  return (
    <Dialog
      {...props}
      title={"Share " + resource}
      trigger={trigger}
      className={clsx("limo-share-dialog", className)}
      footer={
        shareUrl && (
          <CopyButton text={shareUrl} copy={copy}>
            Copy link
          </CopyButton>
        )
      }
    >
      {onInvite && (
        <AccountForm
          label="Invite someone"
          submitLabel="Send invitation"
          success="Invitation sent."
          failure="The invitation could not be sent. Try again."
          onAction={(data) => onInvite({ email: formValue(data, "email"), role: formValue(data, "role") })}
        >
          <Field name="email" label="Invite by email">
            <Input type="email" autoComplete="email" required />
          </Field>
          <Field name="role" label="Access level">
            <Select options={roles} defaultValue={roles.find((role) => !role.disabled)?.value} required />
          </Field>
        </AccountForm>
      )}
    </Dialog>
  )
}
