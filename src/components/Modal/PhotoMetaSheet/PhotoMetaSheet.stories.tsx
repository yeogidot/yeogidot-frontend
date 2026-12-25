import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';
import PhotoMetaSheet from './PhotoMetaSheet';

const meta = {
  title: 'Components/PhotoMetaSheet',
  component: PhotoMetaSheet,
  args: {
    isOpen: true,
    // TravelPhotoComment 전체화면처럼 항상 떠 있는 기본 형태
    dismissible: false,
    heightVar: '--photo-meta-sheet-height',
    onClose: fn(),
    onApply: fn(),
    initialTakenAt: '2026-10-11T14:30:00',
    initialPlace: null,
  },
  decorators: [
    Story => (
      <div
        style={{
          background: '#121c2a',
          minHeight: '100vh',
          position: 'relative',
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PhotoMetaSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLocation: Story = {
  name: '위치 선택됨',
  args: {
    initialPlace: {
      name: '광안리해수욕장',
      address: '부산 수영구 광안해변로 219',
      latitude: 35.1583,
      longitude: 129.119,
    },
  },
};

export const Managed: Story = {
  name: '열기/닫기 제어',
  render: function ManagedStory() {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ padding: 24 }}>
        <button type="button" onClick={() => setOpen(true)}>
          날짜 및 위치 설정 열기
        </button>
        <PhotoMetaSheet
          isOpen={open}
          onClose={() => setOpen(false)}
          onApply={fn()}
          initialTakenAt={new Date().toISOString()}
        />
      </div>
    );
  },
};
