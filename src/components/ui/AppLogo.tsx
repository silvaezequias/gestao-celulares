/** Logo do app, no padrão visual da Magistral Prime (mesmo desenho do NextApps). */
export function AppLogo({ size = 32 }: { size?: number }) {
  return (
    <svg className="app-logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15"/><rect x="30" y="16" width="22" height="38" rx="6" fill="#8c8c8c"/><rect x="9" y="7" width="31" height="50" rx="9" fill="#000"/><rect x="12" y="10" width="25" height="44" rx="6" fill="#fff"/><rect x="20" y="46" width="9" height="3" rx="1.5" fill="#000"/>
    </svg>
  );
}
