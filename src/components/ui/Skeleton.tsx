export function Skel({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`fv-skel ${className}`} style={style} aria-hidden />;
}
