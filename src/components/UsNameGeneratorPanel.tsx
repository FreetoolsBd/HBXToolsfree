import React, { useCallback, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  RefreshCw,
  Trash2,
  UserCheck,
} from 'lucide-react';

interface UsNameGeneratorPanelProps {
  copyTextToClipboard: (text: string) => Promise<boolean>;
}

type GenderFilter = 'all' | 'male' | 'female';
type OutputFormat = 'full' | 'with_username' | 'username_only';

interface GeneratedPerson {
  serial: number;
  fullName: string;
  username: string;
}

const US_MALE_FIRST_NAMES = [
  'Liam', 'Noah', 'Oliver', 'Elijah', 'James', 'William', 'Benjamin', 'Lucas',
  'Henry', 'Theodore', 'Jack', 'Levi', 'Alexander', 'Mason', 'Ethan', 'Daniel',
  'Jacob', 'Michael', 'Logan', 'Jackson', 'Sebastian', 'Aiden', 'Matthew', 'Samuel',
  'David', 'Joseph', 'Carter', 'Owen', 'Wyatt', 'John', 'Luke', 'Dylan',
  'Grayson', 'Isaac', 'Gabriel', 'Julian', 'Mateo', 'Anthony', 'Jaxon', 'Lincoln',
  'Joshua', 'Christopher', 'Andrew', 'Caleb', 'Ryan', 'Nathan', 'Adrian', 'Christian',
  'Maverick', 'Colton', 'Hunter', 'Cameron', 'Connor', 'Landon', 'Austin', 'Nolan',
  'Parker', 'Cooper', 'Chase', 'Evan',
];

const US_FEMALE_FIRST_NAMES = [
  'Olivia', 'Emma', 'Charlotte', 'Amelia', 'Sophia', 'Isabella', 'Ava', 'Mia',
  'Evelyn', 'Luna', 'Harper', 'Camila', 'Sofia', 'Scarlett', 'Elizabeth', 'Eleanor',
  'Emily', 'Chloe', 'Mila', 'Violet', 'Penelope', 'Aria', 'Layla', 'Abigail',
  'Ella', 'Avery', 'Hazel', 'Nora', 'Riley', 'Lily', 'Ellie', 'Zoey',
  'Lillian', 'Addison', 'Grace', 'Natalie', 'Hannah', 'Brooklyn', 'Audrey', 'Claire',
  'Skylar', 'Bella', 'Savannah', 'Leah', 'Anna', 'Caroline', 'Genesis', 'Aaliyah',
  'Kennedy', 'Kinsley', 'Allison', 'Maya', 'Sarah', 'Madelyn', 'Madison', 'Peyton',
  'Autumn', 'Hailey', 'Ruby', 'Serenity',
];

const US_LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
  'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker',
  'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill',
  'Flores', 'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell',
  'Mitchell', 'Carter', 'Roberts', 'Phillips', 'Evans', 'Turner', 'Parker', 'Collins',
  'Edwards', 'Stewart', 'Morris', 'Morales', 'Murphy', 'Cook', 'Rogers', 'Morgan',
  'Peterson', 'Cooper', 'Reed', 'Bailey', 'Bell', 'Gomez', 'Kelly', 'Howard',
  'Ward', 'Cox', 'Diaz', 'Richardson', 'Wood', 'Watson', 'Brooks', 'Bennett',
  'Gray', 'James', 'Reyes', 'Cruz', 'Hughes', 'Price', 'Myers', 'Long', 'Foster',
  'Sanders', 'Ross', 'Powell', 'Sullivan', 'Russell', 'Jenkins', 'Perry', 'Butler',
];

const COUNT_OPTIONS = [1, 5, 10, 25, 50];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildUsername(first: string, last: string): string {
  const cleanFirst = first.toLowerCase().replace(/[^a-z]/g, '');
  const cleanLast = last.toLowerCase().replace(/[^a-z]/g, '');
  const suffix = Math.floor(10 + Math.random() * 89);
  const pattern = Math.floor(Math.random() * 3);
  if (pattern === 0) return `${cleanFirst}_${cleanLast}${suffix}`;
  if (pattern === 1) return `${cleanFirst}${cleanLast}${suffix}`;
  return `${cleanFirst}.${cleanLast}`;
}

function createBatch(count: number, gender: GenderFilter): GeneratedPerson[] {
  const seen = new Set<string>();
  const results: GeneratedPerson[] = [];

  let attempts = 0;
  while (results.length < count && attempts < count * 10) {
    attempts += 1;
    const pool =
      gender === 'male'
        ? US_MALE_FIRST_NAMES
        : gender === 'female'
          ? US_FEMALE_FIRST_NAMES
          : Math.random() < 0.5
            ? US_MALE_FIRST_NAMES
            : US_FEMALE_FIRST_NAMES;

    const first = pickRandom(pool);
    const last = pickRandom(US_LAST_NAMES);
    const fullName = `${first} ${last}`;

    if (seen.has(fullName) && attempts < count * 5) continue;
    seen.add(fullName);

    results.push({
      serial: results.length + 1,
      fullName,
      username: buildUsername(first, last),
    });
  }

  return results;
}

export default function UsNameGeneratorPanel({
  copyTextToClipboard,
}: UsNameGeneratorPanelProps) {
  const [gender, setGender] = useState<GenderFilter>('all');
  const [format, setFormat] = useState<OutputFormat>('full');
  const [count, setCount] = useState<number>(10);
  const [people, setPeople] = useState<GeneratedPerson[]>(() =>
    createBatch(10, 'all')
  );
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [copiedSerial, setCopiedSerial] = useState<number | null>(null);

  const handleGenerate = useCallback(() => {
    setPeople(createBatch(count, gender));
    setCopiedAll(false);
    setCopiedSerial(null);
  }, [count, gender]);

  const handleClear = () => {
    setPeople([]);
    setCopiedAll(false);
    setCopiedSerial(null);
  };

  const formatRowText = (person: GeneratedPerson): string => {
    if (format === 'username_only') return person.username;
    if (format === 'with_username') return `${person.fullName} | @${person.username}`;
    return person.fullName;
  };

  const handleCopyAll = async () => {
    if (people.length === 0) return;
    const ok = await copyTextToClipboard(people.map(formatRowText).join('\n'));
    if (ok) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  const handleCopySingle = async (person: GeneratedPerson) => {
    const ok = await copyTextToClipboard(formatRowText(person));
    if (ok) {
      setCopiedSerial(person.serial);
      window.setTimeout(() => {
        setCopiedSerial((prev) => (prev === person.serial ? null : prev));
      }, 1800);
    }
  };

  const handleDownloadTxt = () => {
    if (people.length === 0) return;
    const blob = new Blob([people.map(formatRowText).join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'us-names.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch flex-1">
      {/* Left Column: Generator Options */}
      <section
        aria-labelledby="name-options-heading"
        className="lg:col-span-5 flex flex-col justify-between gap-6"
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="name-options-heading"
              className="text-lg font-semibold text-[var(--text-main)] leading-snug"
            >
              US Name Generator
            </h2>

            <button
              type="button"
              onClick={handleClear}
              disabled={people.length === 0}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f87171]"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          {/* Gender Filter */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">Gender</span>
            <div
              role="radiogroup"
              aria-label="Gender"
              className="grid grid-cols-3 gap-1.5 p-1 bg-[var(--bg-well)] border border-[var(--border-color)] rounded-full"
            >
              {(['all', 'male', 'female'] as GenderFilter[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setGender(item);
                    setPeople(createBatch(count, item));
                  }}
                  className={`min-h-[34px] px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                    gender === item
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {item === 'all' ? 'All' : item === 'male' ? 'Male' : 'Female'}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">How many names</span>
            <div
              role="radiogroup"
              aria-label="Quantity"
              className="grid grid-cols-5 gap-1.5 p-1 bg-[var(--bg-well)] border border-[var(--border-color)] rounded-full"
            >
              {COUNT_OPTIONS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setCount(num);
                    setPeople(createBatch(num, gender));
                  }}
                  className={`min-h-[34px] px-2 py-1.5 rounded-full text-xs sm:text-sm font-mono font-semibold tabular-nums transition-all duration-200 cursor-pointer ${
                    count === num
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {/* Output Format */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">Output Format</span>
            <div
              role="radiogroup"
              aria-label="Output Format"
              className="grid grid-cols-3 gap-1.5 p-1 bg-[var(--bg-well)] border border-[var(--border-color)] rounded-full"
            >
              <button
                type="button"
                onClick={() => setFormat('full')}
                className={`min-h-[34px] px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  format === 'full'
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Full Name
              </button>
              <button
                type="button"
                onClick={() => setFormat('with_username')}
                className={`min-h-[34px] px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  format === 'with_username'
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Name + @user
              </button>
              <button
                type="button"
                onClick={() => setFormat('username_only')}
                className={`min-h-[34px] px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  format === 'username_only'
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Username
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 bg-[#15803d] hover:bg-[#166534] text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
        >
          <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Generate Random US Names</span>
        </button>
      </section>

      {/* Right Column: Generated Names List */}
      <section
        aria-labelledby="name-output-heading"
        className="lg:col-span-7 flex flex-col gap-4 lg:border-l lg:border-[var(--border-color)] lg:pl-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2
              id="name-output-heading"
              className="text-lg font-semibold text-[var(--text-main)] leading-snug"
            >
              Generated US Names
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)] tabular-nums">
              Total Generated:{' '}
              <strong className="font-semibold text-[var(--green-accent)] font-mono">
                {people.length}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={people.length === 0}
              className="min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 bg-[#15803d] hover:bg-[#166534] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
            >
              {copiedAll ? (
                <>
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Copy All</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={people.length === 0}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>.txt</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-[360px] lg:min-h-[420px] max-h-[500px] bg-[var(--bg-well)] border border-[var(--border-color)] rounded-xl overflow-y-auto transition-colors duration-200">
          {people.length === 0 ? (
            <div className="h-full min-h-[360px] lg:min-h-[420px] flex flex-col items-center justify-center text-center px-6 py-10">
              <div className="w-11 h-11 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center mb-3">
                <UserCheck className="w-5 h-5 text-[var(--green-accent)]" aria-hidden="true" />
              </div>
              <p className="text-[15px] font-medium text-[var(--text-main)]">
                No names generated yet
              </p>
              <p className="text-sm text-[var(--text-muted)] mt-1 max-w-sm leading-relaxed">
                Click Generate Random US Names to create a fresh list of American names.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]" aria-label="Generated US names">
              {people.map((person) => (
                <li
                  key={person.serial}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-8 text-right font-mono text-xs text-[var(--text-subtle)] tabular-nums select-none shrink-0">
                      {person.serial}.
                    </span>

                    {format === 'with_username' ? (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                        <span className="text-sm font-medium text-[var(--text-main)] select-all">
                          {person.fullName}
                        </span>
                        <span className="text-xs font-mono text-[var(--text-muted)] select-all">
                          @{person.username}
                        </span>
                      </div>
                    ) : (
                      <span
                        className={`text-sm truncate select-all ${
                          format === 'username_only'
                            ? 'font-mono text-[var(--text-main)]'
                            : 'font-medium text-[var(--text-main)]'
                        }`}
                      >
                        {formatRowText(person)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopySingle(person)}
                    aria-label={`Copy ${person.fullName}`}
                    className="min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                  >
                    {copiedSerial === person.serial ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
