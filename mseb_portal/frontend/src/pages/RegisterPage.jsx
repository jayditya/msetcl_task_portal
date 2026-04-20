import { AlertCircle, Building2, Eye, EyeOff, IdCard, Loader2, Lock, Mail, Phone, User } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const DESIGNATIONS = [
  { value: 'SE',  label: 'SE — Superintending Engineer' },
  { value: 'EE',  label: 'EE — Executive Engineer' },
  { value: 'AEE', label: 'AEE — Assistant Executive Engineer' },
  { value: 'AE',  label: 'AE — Assistant Engineer' },
  { value: 'JE',  label: 'JE — Junior Engineer' },
]

const DEPARTMENTS = [
  'Civil',
  'Electrical',
  'Transmission',
  'HR',
  'IT',
  'Finance',
]

const INITIAL = {
  full_name:        '',
  username:         '',
  email:            '',
  employee_id:      '',
  phone_number:     '',
  designation:      '',
  department:       '',
  password:         '',
  password_confirm: '',
}

function InputField({ label, icon: Icon, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <div className="relative">
        {Icon && (
          <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        )}
        {children}
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export default function RegisterPage() {
  const { login } = useAuth()
  const navigate   = useNavigate()

  const [form, setForm]       = useState(INITIAL)
  const [showPwd, setShowPwd] = useState(false)
  const [showCfm, setShowCfm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const inputClass = (name) =>
    `w-full pl-9 pr-4 py-2.5 rounded-lg border text-sm text-slate-800
     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
     placeholder:text-slate-400 transition ${
       fieldErrors[name] ? 'border-red-400 bg-red-50' : 'border-slate-300'
     }`

  const selectClass = (name) =>
    `w-full pl-9 pr-4 py-2.5 rounded-lg border text-sm text-slate-800
     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
     transition bg-white ${
       fieldErrors[name] ? 'border-red-400 bg-red-50' : 'border-slate-300'
     }`

  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    setFieldErrors(fe => ({ ...fe, [name]: undefined }))
    setError(null)
  }

  // Flatten DRF error object into per-field messages
  function parseErrors(data) {
    const fields = {}
    let general = null
    for (const [key, val] of Object.entries(data)) {
      const msg = Array.isArray(val) ? val.join(' ') : String(val)
      if (key === 'non_field_errors' || key === 'detail' || key === 'error') {
        general = msg
      } else {
        fields[key] = msg
      }
    }
    return { fields, general }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    // Basic client-side check
    if (form.password !== form.password_confirm) {
      setFieldErrors({ password_confirm: 'Passwords do not match.' })
      return
    }

    setLoading(true)
    try {
      // Step 1: Register
      const payload = {
        username:         form.username,
        email:            form.email,
        full_name:        form.full_name,
        employee_id:      form.employee_id,
        password:         form.password,
        password_confirm: form.password_confirm,
        ...(form.phone_number && { phone_number: form.phone_number }),
        ...(form.designation  && { designation:  form.designation  }),
        ...(form.department   && { department:   form.department   }),
      }
      await api.post('/api/accounts/register/', payload)

      // Step 2: Auto-login so the user lands on /dashboard
      await login(form.username, form.password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err.response?.data) {
        const { fields, general } = parseErrors(err.response.data)
        setFieldErrors(fields)
        setError(general || (Object.keys(fields).length ? 'Please fix the errors below.' : 'Registration failed.'))
      } else {
        setError('Unable to reach the server. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">

      {/* Card */}
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">

        {/* Header band */}
        <div className="bg-blue-700 px-8 py-7 text-white text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center">
              <IdCard size={16} />
            </div>
          </div>
          <h1 className="text-xl font-bold tracking-wide">MSETCL Task Portal</h1>
          <p className="text-blue-200 text-sm mt-1">New Employee Registration</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 py-8 space-y-4">

          {/* Global error banner */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200">
              <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Two-column row: Full Name + Username */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField label="Full Name" icon={User} error={fieldErrors.full_name}>
              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                autoComplete="name"
                placeholder="e.g. Rajesh Kumar"
                required
                className={inputClass('full_name')}
              />
            </InputField>

            <InputField label="Username" icon={User} error={fieldErrors.username}>
              <input
                type="text"
                name="username"
                value={form.username}
                onChange={handleChange}
                autoComplete="username"
                placeholder="Login username"
                required
                className={inputClass('username')}
              />
            </InputField>
          </div>

          {/* Email */}
          <InputField label="Email Address" icon={Mail} error={fieldErrors.email}>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              placeholder="employee@msetcl.gov.in"
              required
              className={inputClass('email')}
            />
          </InputField>

          {/* Employee ID */}
          <InputField
            label="Employee ID"
            icon={IdCard}
            error={fieldErrors.employee_id}
          >
            <input
              type="text"
              name="employee_id"
              value={form.employee_id}
              onChange={handleChange}
              placeholder="MSETCL-12345"
              required
              className={inputClass('employee_id')}
            />
            {!fieldErrors.employee_id && (
              <p className="mt-1 text-xs text-slate-400">Format: MSETCL-NNNNN</p>
            )}
          </InputField>

          {/* Two-column row: Designation + Department */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField label="Designation (optional)" icon={Building2} error={fieldErrors.designation}>
              <select
                name="designation"
                value={form.designation}
                onChange={handleChange}
                className={selectClass('designation')}
              >
                <option value="">— Select —</option>
                {DESIGNATIONS.map(d => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </InputField>

            <InputField label="Department (optional)" icon={Building2} error={fieldErrors.department}>
              <select
                name="department"
                value={form.department}
                onChange={handleChange}
                className={selectClass('department')}
              >
                <option value="">— Select —</option>
                {DEPARTMENTS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </InputField>
          </div>

          {/* Phone (optional) */}
          <InputField label="Phone Number (optional)" icon={Phone} error={fieldErrors.phone_number}>
            <input
              type="tel"
              name="phone_number"
              value={form.phone_number}
              onChange={handleChange}
              autoComplete="tel"
              placeholder="+91 98765 43210"
              className={inputClass('phone_number')}
            />
          </InputField>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs text-slate-400 uppercase tracking-wider">
                Set Password
              </span>
            </div>
          </div>

          {/* Password */}
          <InputField label="Password" icon={Lock} error={fieldErrors.password}>
            <input
              type={showPwd ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              required
              className={`${inputClass('password')} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPwd(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              tabIndex={-1}
            >
              {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </InputField>

          {/* Confirm Password */}
          <InputField label="Confirm Password" icon={Lock} error={fieldErrors.password_confirm}>
            <input
              type={showCfm ? 'text' : 'password'}
              name="password_confirm"
              value={form.password_confirm}
              onChange={handleChange}
              autoComplete="new-password"
              placeholder="Re-enter password"
              required
              className={`${inputClass('password_confirm')} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowCfm(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              tabIndex={-1}
            >
              {showCfm ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </InputField>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800
                       text-white font-semibold text-sm transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : null}
            {loading ? 'Creating account…' : 'Create Account'}
          </button>

          {/* Sign in link */}
          <p className="text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link
              to="/"
              className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              Sign in here
            </Link>
          </p>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 pb-6">
          Maharashtra State Electricity Transmission Co. Ltd.
        </p>
      </div>
    </div>
  )
}
