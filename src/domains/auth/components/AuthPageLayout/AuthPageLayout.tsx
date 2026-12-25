import type { ReactNode } from 'react';
import AppBar from '@components/AppBar/AppBar';
import LogoImg from '@assets/images/Logo.svg';
import classes from './AuthPageLayout.module.css';

type AuthPageLayoutProps = {
  title?: string;
  onBack?: () => void;
  rightAction?: ReactNode;
  centered?: boolean;
  compact?: boolean;
  children: ReactNode;
};

export default function AuthPageLayout({
  title,
  onBack,
  rightAction,
  centered = false,
  compact = false,
  children,
}: AuthPageLayoutProps) {
  return (
    <div className={`${classes.page} ${title ? classes.withAppBar : ''}`}>
      {title && (
        <AppBar title={title} onBack={onBack} rightAction={rightAction} />
      )}
      <main
        className={`${classes.content} ${centered ? classes.centered : ''}`}
      >
        <div
          className={`${classes.brand} ${compact ? classes.brandCompact : ''}`}
        >
          <img src={LogoImg} className={classes.logo} alt="여기닷" />
        </div>
        {children}
      </main>
    </div>
  );
}
