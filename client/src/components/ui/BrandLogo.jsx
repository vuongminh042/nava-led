import { Link } from 'react-router-dom';

export function BrandLogo({
  storeName = 'NAVA LED',
  logoUrl = '/logo.svg',
  linkTo = '/',
  markClassName = 'h-8 w-8',
  textClassName = 'text-base',
  showText = false,
}) {
  const content = (
    <>
      <img src={logoUrl || '/logo.svg'} alt={storeName} className={`${markClassName} shrink-0 object-contain`} />
      {showText && (
        <span className={`${textClassName} truncate font-extrabold tracking-tight text-[var(--text-primary)]`}>
          {storeName}
        </span>
      )}
    </>
  );

  if (!linkTo) return <div className="flex items-center gap-2.5">{content}</div>;
  return (
    <Link to={linkTo} className="flex items-center gap-2.5">
      {content}
    </Link>
  );
}
