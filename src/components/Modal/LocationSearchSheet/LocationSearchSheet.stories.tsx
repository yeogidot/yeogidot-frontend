import type { Meta, StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';
import LocationSearchSheet from './LocationSearchSheet';

const meta = {
  title: 'Components/LocationSearchSheet',
  component: LocationSearchSheet,
  args: {
    isOpen: true,
    onClose: fn(),
    onSelect: fn(),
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
} satisfies Meta<typeof LocationSearchSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
