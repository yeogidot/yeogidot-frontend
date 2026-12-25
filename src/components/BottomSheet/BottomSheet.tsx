import { useEffect, useRef, type ReactNode } from 'react';
import { Sheet } from 'react-modal-sheet';
import classes from './BottomSheet.module.css';

/** 기본 시트 열림/닫힘 애니메이션. 라이브러리 기본값(0.2s)보다 느리게 한다. */
const SHEET_TWEEN = { ease: 'easeOut', duration: 0.3 } as const;

/* 라이브러리가 decorative로 인라인 지정하는 8px 라운드/검정 그림자를 프로젝트
   토큰으로 덮어쓴다. 흰 배경은 컨테이너(핸들 포함)에 깔리고, 둥근 모서리
   바깥은 자연히 투명해져서 뒤에 있는 사진이 보인다. */
const CONTAINER_STYLE = {
  backgroundColor: '#ffffff',
  borderTopLeftRadius: 16,
  borderTopRightRadius: 16,
  boxShadow: '0 -4px 20px -2px rgba(24, 34, 48, 0.12)',
} as const;

const HEADER_STYLE = {
  paddingTop: 12,
  paddingBottom: 4,
  boxSizing: 'border-box',
} as const;

const BACKDROP_STYLE = {
  /* backdrop opacity가 열림 진행도(yProgress)를 따라 50% 스냅에서 약 0.5이므로
     기준 알파를 키워 모달 오버레이(0.45)와 체감을 맞춘다. */
  backgroundColor: 'rgba(18, 28, 42, 0.75)',
} as const;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /**
   * 시트가 멈울 지점. 0~1 사이 값은 시트 높이 대비 비율, 그 외 값은 px.
   * react-modal-sheet 규격에 따라 오름차순이며 0(닫힘)과 1(전체 펼침)을 포함해야 한다.
   */
  snapPoints?: number[];
  initialSnap?: number;
  /** 겹쳐 열리는 시트가 있으면 뒷 시트보다 큰 값을 준다. */
  zIndex?: number;
  /** backdrop으로 뒷내용을 디밍할지. 기본 시트는 false, 위에 얹히는 시트는 true. */
  dimmed?: boolean;
  /** 드래그·backdrop 탭으로 닫을 수 있는지. 항상 열려 있어야 하는 기본 시트는 false. */
  dismissible?: boolean;
  /**
   * 'full': 화면 대비 비율로 스냅,
   * 'content': 내용 높이만큼만 차지(여백 없이 디자인 시안 높이).
   */
  detent?: 'default' | 'full' | 'content';
  /**
   * 스크롤 영역(scroller)의 고정 높이. content detent와 함께 쓰면 시트 전체
   * 높이를 정확히 맞출 수 있다(컨테이너 height는 content detent에서 auto 강제,
   * scrollStyle은 사용자 지정이 우선이라 여기만 통한다).
   */
  contentHeight?: string;
  /**
   * 지정하면 시트 실측 높이를 이 CSS 변수로 document에 내보낸다.
   * "사진은 시트 위 영역에만" 배치할 때 calc(100vh - var(...))로 쓴다.
   */
  heightVar?: string;
}

export default function BottomSheet({
  isOpen,
  onClose,
  title,
  children,
  snapPoints = [0, 0.5, 1],
  initialSnap = 1,
  zIndex = 1000,
  dimmed = true,
  dismissible = true,
  detent = 'full',
  contentHeight,
  heightVar,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!heightVar) return;
    const el = containerRef.current;
    if (!el) return;

    const publish = () => {
      document.documentElement.style.setProperty(
        heightVar,
        `${Math.round(el.getBoundingClientRect().height)}px`
      );
    };
    publish();

    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, [heightVar, isOpen, detent]);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      detent={detent}
      snapPoints={snapPoints}
      initialSnap={initialSnap}
      disableDismiss={!dismissible}
      disableDrag={!dismissible}
      /* 닫히면 안 되는 기본 시트는 화면에 처음부터 떠 있는 것처럼
         진입 애니메이션 없이 즉시 표시한다. */
      prefersReducedMotion={!dismissible}
      tweenConfig={SHEET_TWEEN}
      style={{ zIndex }}
    >
      <Sheet.Container
        ref={containerRef}
        className={classes.container}
        style={CONTAINER_STYLE}
      >
        <Sheet.Header className={classes.header} style={HEADER_STYLE}>
          <div className={classes.handle} aria-hidden="true" />
        </Sheet.Header>
        <Sheet.Content
          className={classes.content}
          scrollStyle={contentHeight ? { height: contentHeight } : undefined}
        >
          <div className={classes.inner}>
            {title ? <h2 className={classes.title}>{title}</h2> : null}
            {children}
          </div>
        </Sheet.Content>
      </Sheet.Container>
      {dimmed ? (
        <Sheet.Backdrop
          className={classes.backdrop}
          style={BACKDROP_STYLE}
          onClick={onClose}
        />
      ) : null}
    </Sheet>
  );
}
