import type { ReactNode } from 'react';
import { Sheet } from 'react-modal-sheet';
import classes from './BottomSheet.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /**
   * 시트가 멈울 지점. 0~1 사이 값은 화면 높이 대비 비율, 그 외 값은 px.
   * react-modal-sheet 규격에 따라 오름차순이며 0(닫힘)과 1(전체 펼침)을 포함해야 한다.
   */
  snapPoints?: number[];
  initialSnap?: number;
  /** 겹쳐 열리는 시트가 있으면 뒷 시트보다 큰 값을 준다. */
  zIndex?: number;
}

export default function BottomSheet({
  isOpen,
  onClose,
  title,
  children,
  snapPoints = [0, 0.5, 1],
  initialSnap = 1,
  zIndex = 1000,
}: Props) {
  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      snapPoints={snapPoints}
      initialSnap={initialSnap}
      style={{ zIndex }}
    >
      <Sheet.Container className={classes.container}>
        <Sheet.Header className={classes.header}>
          <div className={classes.handle} aria-hidden="true" />
        </Sheet.Header>
        <Sheet.Content className={classes.content}>
          <div className={classes.inner}>
            {title ? <h2 className={classes.title}>{title}</h2> : null}
            {children}
          </div>
        </Sheet.Content>
      </Sheet.Container>
      <Sheet.Backdrop className={classes.backdrop} onClick={onClose} />
    </Sheet>
  );
}
