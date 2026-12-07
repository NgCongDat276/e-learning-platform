import React from 'react';
import { Button, theme } from 'antd';
import { ChevronLeftIcon, ChevronRightIcon, TrophyIcon } from "../../../components/icons";
import { useTranslation } from 'react-i18next';
import type { ClassroomLesson } from '../../../types/enrollment.types';

interface LearningFooterProps {
  prevLesson: ClassroomLesson | null;
  nextLesson: ClassroomLesson | null;
  onSelectLesson: (lesson: ClassroomLesson) => void;
}

export const LearningFooter: React.FC<LearningFooterProps> = ({
  prevLesson,
  nextLesson,
  onSelectLesson,
}) => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();

  return (
    <footer
      style={{
        marginTop: 'auto',
        borderTop: `1px solid ${token.colorBorder}`,
        backgroundColor: token.colorBgContainer, // #ffffff
        padding: '16px 36px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        bottom: 0,
        zIndex: 90,
        boxShadow: '0 -1px 3px 0 rgba(0, 0, 0, 0.03)',
      }}
    >
      {/* Previous Lesson */}
      {prevLesson ? (
        <Button
          icon={<ChevronLeftIcon />}
          onClick={() => onSelectLesson(prevLesson)}
          style={{
            borderRadius: 4,
            backgroundColor: token.colorBgContainer,
            borderColor: token.colorBorder,
            color: token.colorText,
            fontWeight: 600,
            boxShadow: '1px 1px 0px 0px var(--c-shadow)',
          }}
        >
          {t('footer.previousLesson')}
        </Button>
      ) : (
        <div />
      )}

      {/* Next Lesson / Finished CTA */}
      {nextLesson ? (
        <Button
          type="primary"
          icon={<ChevronRightIcon />}
          onClick={() => onSelectLesson(nextLesson)}
          style={{
            borderRadius: 4,
            backgroundColor: token.colorPrimary, // #a3e635
            color: 'var(--c-ink-fixed)', // #262626
            border: `1px solid ${token.colorText}`,
            fontWeight: 700,
            boxShadow: 'var(--shadow-hard)',
            height: 40,
            padding: '0 20px',
          }}
        >
          {t('footer.next', { title: nextLesson.title })}
        </Button>
      ) : (
        <Button
          type="primary"
          icon={<TrophyIcon />}
          style={{
            borderRadius: 4,
            backgroundColor: token.colorPrimary,
            color: 'var(--c-ink-fixed)',
            border: `1px solid ${token.colorText}`,
            fontWeight: 700,
            boxShadow: 'var(--shadow-hard)',
            height: 40,
            padding: '0 20px',
          }}
        >
          {t('footer.curriculumComplete')}
        </Button>
      )}
    </footer>
  );
};
