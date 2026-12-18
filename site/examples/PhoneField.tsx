import { Field, PhoneField } from "@limo-ui/react"

export default function Example() {
  return (
    <Field
      label="Callback number"
      description="Include the country code and any extension."
      validationMode="onBlur"
      validate={(value) => {
        const phone = String(value ?? "").trim()
        return phone && phone.replace(/\D/g, "").length < 7 ? "Enter at least seven digits." : null
      }}
    >
      <PhoneField name="phone" placeholder="+1 202 555 0148" />
    </Field>
  )
}
