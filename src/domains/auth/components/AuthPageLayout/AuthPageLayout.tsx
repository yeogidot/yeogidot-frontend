import type { ReactNode } from 'react';
import LogoImg from '@assets/images/Logo.svg';
import BackButton from '@components/Buttons/BackButton/BlackBackButton/BlackBackButton';
import classes from './AuthPageLayout.module.css';

type AuthPageLayoutProps = {
  title: string;
  description: string;
  onBack: () => void;
  centered?: boolean;
  compact?: boolean;
  children: ReactNode;
};

export default function AuthPageLayout({
  title,
  description,
  onBack,
  centered = false,
  compact = false,
  children,
}: AuthPageLayoutProps) {
  return (
    <div className={classes.page}>
      <header className={classes.header}>
        <BackButton onClick={onBack} />
      </header>
      <main
        className={`${classes.content} ${centered ? classes.centered : ''}`}
      >
        <div
          className={`${classes.brand} ${compact ? classes.brandCompact : ''}`}
        >
          <img src={LogoImg} className={classes.logo} alt="여기닷" />
          <h1 className={classes.title}>{title}</h1>
          <p className={classes.description}>{description}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
