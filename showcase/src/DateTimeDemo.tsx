import { type ReactNode, useState } from "react";
import { DateField, DateTimeField, FieldHint, SelectField, TimeField } from "../../src";

const LOCALES = [
  { value: "en-GB", label: "English (UK)" },
  { value: "en-US", label: "English (US)" },
  { value: "fr-FR", label: "Français" },
  { value: "de-DE", label: "Deutsch" },
  { value: "ar-EG", label: "العربية" },
  { value: "ja-JP", label: "日本語" },
];

const PARIS = "Europe/Paris";

const pad = (value: number) => String(value).padStart(2, "0");
const isoDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const isoTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

function daysFromNow(count: number, hour: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + count, hour);
}

function Item({
  title,
  kind,
  children,
}: {
  title: string;
  kind: "date" | "time" | "both";
  children: ReactNode;
}) {
  return (
    <div className={`sc-dates__item sc-dates__item--${kind}`}>
      <h3 className="sc-subtitle">{title}</h3>
      {children}
    </div>
  );
}

/** Each field with and without a minimum, in a chosen language, and the two days clocks change. */
export function DateTimeDemo() {
  const [locale, setLocale] = useState("en-GB");
  const [now] = useState(() => new Date());
  const [date, setDate] = useState<string | null>(isoDay(daysFromNow(1, 8)));
  const [anyDate, setAnyDate] = useState<string | null>(isoDay(daysFromNow(1, 8)));
  const [empty, setEmpty] = useState<string | null>(null);
  const [passed, setPassed] = useState<string | null>(isoDay(daysFromNow(-2, 8)));
  const [time, setTime] = useState<string | null>("08:00");
  const [todayTime, setTodayTime] = useState<string | null>("00:00");
  const [both, setBoth] = useState<Date | null>(daysFromNow(1, 8));
  const [forward, setForward] = useState<Date | null>(new Date("2027-03-28T01:30:00+01:00"));
  const [back, setBack] = useState<Date | null>(new Date("2027-10-31T02:30:00+02:00"));

  return (
    <div className="sc-dates">
      <Item title="Language and region" kind="date">
        <SelectField label="Locale" value={locale} options={LOCALES} onChange={setLocale} />
      </Item>
      <Item title="Date, from today on" kind="date">
        <DateField
          label="Send on"
          locale={locale}
          value={date}
          min={isoDay(now)}
          onChange={setDate}
        />
      </Item>
      <Item title="Any date" kind="date">
        <DateField label="Birthday" locale={locale} value={anyDate} onChange={setAnyDate} />
      </Item>
      <Item title="Empty" kind="date">
        <DateField label="Remind on" locale={locale} value={empty} onChange={setEmpty} />
      </Item>
      <Item title="Passed" kind="date">
        <DateField
          label="Publish on"
          locale={locale}
          value={passed}
          min={isoDay(now)}
          onChange={setPassed}
        />
      </Item>
      <Item title="Time" kind="time">
        <TimeField label="Start at" locale={locale} value={time} onChange={setTime} />
      </Item>
      <Item title="Time, from now on" kind="time">
        <TimeField
          label="Send at"
          locale={locale}
          value={todayTime}
          min={isoTime(now)}
          onChange={setTodayTime}
        />
      </Item>
      <Item title="Date and time, from now on" kind="both">
        <DateTimeField
          label="Send later"
          locale={locale}
          value={both}
          min={now}
          onChange={setBoth}
        />
        <FieldHint>{both?.toISOString() ?? "null"}</FieldHint>
      </Item>
      <Item title="Clocks go forward: Paris, no 02:00 to 02:59" kind="both">
        <DateTimeField
          label="Spring"
          locale={locale}
          timeZone={PARIS}
          value={forward}
          onChange={setForward}
        />
        <FieldHint>{forward?.toISOString() ?? "null"}</FieldHint>
      </Item>
      <Item title="Clocks go back: Paris, 02:00 to 02:59 twice" kind="both">
        <DateTimeField
          label="Autumn"
          locale={locale}
          timeZone={PARIS}
          value={back}
          onChange={setBack}
        />
        <FieldHint>{back?.toISOString() ?? "null"}</FieldHint>
      </Item>
    </div>
  );
}
