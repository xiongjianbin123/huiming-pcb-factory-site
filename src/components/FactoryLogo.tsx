import './FactoryLogo.css';

export function FactoryLogo({ variant = 'mark' }: { variant?: 'mark' | 'wordmark' }) {
  return <span className={`factory-logo factory-logo--${variant}`} role="img" aria-label="汇铭智能">
    <img src={`${import.meta.env.BASE_URL}branding/${variant === 'wordmark' ? 'huiming-horizontal.jpg' : 'huiming-stacked.jpg'}`} alt="" aria-hidden="true" decoding="async" />
  </span>;
}
