import { Clock } from "lucide-react";
import { useState } from "react";
import { Button, DateTimePicker, SegmentedControl } from "../../src";

type Hours = 12 | 24;

const CHOICES = [
  { name: "Tomorrow", days: 1, hour: 8 },
  { name: "In two days", days: 2, hour: 9 },
  { name: "In five days", days: 5, hour: 8 },
  { name: "In a week", days: 7, hour: 8 },
];

function daysFromNow(count: number, hour: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + count, hour);
}

const REPEATED = new Date("2027-10-31T02:30:00+01:00");

/** A sheet no taller than its window: the title and the buttons stay, the middle scrolls. */
function SendAtSheet({ hours, initial, zone }: { hours: Hours; initial: Date; zone?: string }) {
  const [now] = useState(() => new Date());
  const [value, setValue] = useState(initial);
  const write = (date: Date, options: Intl.DateTimeFormatOptions) =>
    date.toLocaleString("en-GB", { ...options, hour12: hours === 12, timeZone: zone });
  const time = { hour: "2-digit", minute: "2-digit" } as const;

  return (
    <section className="sc-sheet" aria-label="Send at">
      <h3 className="sc-sheet__title">Send at</h3>
      <div className="sc-sheet__middle">
        <div className="sc-choices">
          {CHOICES.map(({ name, days, hour }) => {
            const at = daysFromNow(days, hour);
            return (
              <button
                key={name}
                type="button"
                className="sc-choice"
                aria-pressed={at.getTime() === value.getTime()}
                onClick={() => setValue(at)}
              >
                {name}
                <span>{write(at, { weekday: "short", ...time })}</span>
              </button>
            );
          })}
        </div>
        <DateTimePicker
          label="Send at"
          locale="en-GB"
          hours={hours}
          timeZone={zone}
          value={value}
          min={now}
          onChange={setValue}
        />
      </div>
      <footer className="sc-sheet__footer">
        <Clock size={14} aria-hidden />
        <span>
          Leaves {write(value, { day: "numeric", month: "short", ...time, timeZoneName: "short" })}
        </span>
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary">Set time</Button>
      </footer>
    </section>
  );
}

/** The picker in a sheet: at its full size, in the smallest windows, and disabled. */
export function SendAtDemo() {
  const [hours, setHours] = useState<Hours>(24);
  const [tomorrow] = useState(() => daysFromNow(1, 8));
  return (
    <div className="sc-inline">
      <div className="sc-inline__clock">
        <SegmentedControl
          label="Clock"
          value={hours}
          options={[
            { value: 24, label: "24 h" },
            { value: 12, label: "12 h" },
          ]}
          onChange={setHours}
        />
      </div>
      <h3 className="sc-subtitle">In a window of 900 by 640</h3>
      <div className="sc-window sc-window--main">
        <SendAtSheet hours={hours} initial={tomorrow} />
      </div>
      <h3 className="sc-subtitle">
        In a small message window: a sheet 406 wide, on the day the clocks go back in Paris
      </h3>
      <div className="sc-window sc-window--message">
        <SendAtSheet hours={hours} initial={REPEATED} zone="Europe/Paris" />
      </div>
      <h3 className="sc-subtitle">Alone, as narrow as it can be, and disabled</h3>
      <div className="sc-inline__alone">
        <DateTimePicker
          label="Snooze until"
          locale="en-GB"
          hours={hours}
          value={tomorrow}
          disabled
          onChange={() => {}}
        />
      </div>
    </div>
  );
}
