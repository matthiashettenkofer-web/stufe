// One set: 24 px grid, 1.75 px round strokes, no fills.
const paths = {
  heute: 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v11.5A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5ZM8 3.5v4M16 3.5v4M3.5 10.5h17M8 15.2h4',
  essen: 'M3.5 11.5h17a8.5 8.5 0 0 1-5 7.5v1h-7v-1a8.5 8.5 0 0 1-5-7.5ZM8.5 8c-1-1.5 1-2.5 0-4M13 8c-1-1.5 1-2.5 0-4',
  fasten: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17ZM12 7.5V12l3 2',
  training: 'M8.3 10.3 7.2 6.2A2.2 2.2 0 0 1 9.3 3.5h5.4a2.2 2.2 0 0 1 2.1 2.7l-1.1 4.1M8 20.5a6.3 6.3 0 1 1 8 0Z',
  verlauf: 'M3.5 4v14.5A1.5 1.5 0 0 0 5 20h15.5M7.5 15l3.5-4.5 3.5 2.5L20 6.5',
  einstellungen: 'M4 7.5h9M18 7.5h2M4 16.5h2M11 16.5h9M15.5 5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5ZM8.5 14a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5Z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  haken: 'M5 12.5l4.5 4.5L19 7.5',
  barcode: 'M4 6v12M7.5 6v12M11 6v12M13.5 6v12M17 6v12M20 6v12',
  suche: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13ZM15.5 15.5 20 20',
  links: 'M14.5 5.5 8 12l6.5 6.5',
  hoch: 'M6 14.5l6-6 6 6',
  runter: 'M6 9.5l6 6 6-6',
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
