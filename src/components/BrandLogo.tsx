import './BrandLogo.css';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'dark', size = 'md', showWordmark = true }) => (
  <div className={`brand-logo brand-logo--${variant} brand-logo--${size}`}>
    <img className="brand-logo__mark" src="/codexclub-mark.svg" alt="" aria-hidden="true" />
    {showWordmark && (
      <span className="brand-logo__word">
        Codex<span>Club</span>
      </span>
    )}
  </div>
);

export default BrandLogo;
