import { NativeSelect } from '@/components/ui/native-select'
import { formatWallTime } from '@/lib/schedule'

type Props = {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}

export function TimeSelect({ label, value, options, onChange }: Props) {
  return (
    <NativeSelect
      aria-label={label}
      className="w-24"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((time) => (
        <option key={time} value={time}>
          {formatWallTime(time)}
        </option>
      ))}
    </NativeSelect>
  )
}
