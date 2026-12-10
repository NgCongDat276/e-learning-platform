import React from 'react';
import { Empty } from 'antd';
import type { EmptyProps } from 'antd';
import { IconTile } from './IconTile';
import { InboxIcon } from './icons';

interface EmptyStateProps extends Omit<EmptyProps, 'image'> {
  icon?: React.ReactNode;
}

/** antd Empty with an icon tile in place of the grey tray illustration. */
export const EmptyState: React.FC<EmptyStateProps> = ({ icon = <InboxIcon />, ...rest }) => (
  <Empty image={<IconTile icon={icon} size={56} />} styles={{ image: { height: 'auto', marginBottom: 12 } }} {...rest} />
);
