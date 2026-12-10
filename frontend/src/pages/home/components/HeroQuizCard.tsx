import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon, ListIcon, RotateCwIcon } from '../../../components/icons';
import { HOME_ART } from '../homeArt';

export const HERO_QUIZ_ID = 'hero-quiz';

interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explain: string;
}

const HandArrow = () => (
  <svg viewBox="0 0 48 32" width="44" height="30" aria-hidden>
    <path d="M44 26C30 28 14 22 8 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M3 12l5-7 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface HeroQuizCardProps {
  onlineUsers: number;
}

export const HeroQuizCard: React.FC<HeroQuizCardProps> = ({ onlineUsers }) => {
  const { t } = useTranslation('home');
  const questions = t('heroQuiz.questions', { returnObjects: true }) as QuizQuestion[];
  const total = questions.length;

  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(() => questions.map(() => null));
  const [done, setDone] = useState(false);

  const current = questions[index];
  const picked = picks[index];
  const answered = picked !== null;
  const score = picks.filter((p, i) => p === questions[i].answer).length;

  const pick = (option: number) => {
    if (answered || done) return;
    setPicks((prev) => prev.map((p, i) => (i === index ? option : p)));
  };
  const retry = () => {
    if (done) {
      setPicks(questions.map(() => null));
      setIndex(0);
      setDone(false);
      return;
    }
    setPicks((prev) => prev.map((p, i) => (i === index ? null : p)));
  };
  const next = () => {
    if (!answered) return;
    if (index === total - 1) setDone(true);
    else setIndex(index + 1);
  };
  const prev = () => {
    if (done) setDone(false);
    else if (index > 0) setIndex(index - 1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 4) pick(n - 1);
    else if (e.key === 'Enter') next();
    else if (e.key.toLowerCase() === 'r') retry();
  };

  const optionState = (option: number) => {
    if (!answered) return undefined;
    if (option === current.answer) return 'correct';
    return option === picked ? 'wrong' : 'dim';
  };

  const isCorrect = answered && picked === current.answer;
  const mascotSrc = done || isCorrect ? HOME_ART.mascotHappy : answered ? HOME_ART.mascotOops : HOME_ART.mascot;
  const bubble = done
    ? t('heroQuiz.bubbleDone')
    : answered
      ? isCorrect
        ? t('heroQuiz.correct')
        : t('heroQuiz.incorrect')
      : t('heroQuiz.bubble');
  const progress = ((done ? total : index + (answered ? 1 : 0)) / total) * 100;

  return (
    <div className="hero-quiz-wrap">
      <div className="hero-quiz-mascot">
        <img src={mascotSrc} alt="" width={104} height={104} />
        <p className="hero-quiz-bubble" aria-live="polite">
          {bubble}
        </p>
      </div>

      <div className="monitor">
        <div
          id={HERO_QUIZ_ID}
          className="monitor-screen"
          tabIndex={0}
          role="group"
          aria-label={t('heroQuiz.title')}
          onKeyDown={handleKeyDown}
        >
          <div className="monitor-bar">
            <span className="monitor-dots" aria-hidden>
              <span />
              <span />
              <span />
            </span>
            {onlineUsers > 0 && (
              <span className="online-badge" role="status">
                <span className="online-dot" aria-hidden />
                {t('heroQuiz.online', { count: onlineUsers })}
              </span>
            )}
          </div>
          <div className="monitor-content">
            <div className="notebook-head">
              <span className="notebook-head-icon" aria-hidden>
                <ListIcon />
              </span>
              <div>
                <strong>{t('heroQuiz.title')}</strong>
                <span>{t('heroQuiz.subtitle', { count: total })}</span>
              </div>
            </div>
            <div className="notebook-progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${progress}%` }} />
            </div>

            <div className="notebook-panel">
              {done ? (
                <div className="notebook-done">
                  <p className="notebook-question">{t('heroQuiz.doneTitle', { score, total })}</p>
                  <p className="notebook-explain">{t('heroQuiz.doneText')}</p>
                  <Link to="/courses/javascript-co-ban" className="notebook-done-link">
                    {t('heroQuiz.doneCta')} <ArrowRightIcon />
                  </Link>
                </div>
              ) : (
                <>
                  <p className="notebook-count">{t('heroQuiz.progress', { current: index + 1, total })}</p>
                  <p className="notebook-question">{current.question}</p>
                  <div className="notebook-options">
                    {current.options.map((option, i) => (
                      <button
                        key={option}
                        type="button"
                        className="quiz-opt"
                        data-state={optionState(i)}
                        aria-pressed={picked === i}
                        onClick={() => pick(i)}
                      >
                        <span className="keycap">{i + 1}</span>
                        {option}
                      </button>
                    ))}
                  </div>
                  <p className="notebook-explain" aria-live="polite">
                    {answered ? current.explain : ' '}
                  </p>
                </>
              )}
            </div>

            <div className="notebook-toolbar">
              <button type="button" className="notebook-round" onClick={prev} disabled={!done && index === 0} aria-label={t('heroQuiz.keys.prev')}>
                <ChevronLeftIcon />
              </button>
              <span className="notebook-chip hide-on-narrow">
                <span className="keycap">1–4</span>
                {t('heroQuiz.keys.choose')}
              </span>
              <button type="button" className="notebook-chip" onClick={retry}>
                <span className="keycap">R</span>
                <RotateCwIcon className="hide-on-narrow" />
                {t('heroQuiz.keys.retry')}
              </button>
              <button type="button" className="notebook-chip notebook-chip-primary" onClick={next} disabled={!answered || done}>
                <span className="keycap">Enter</span>
                {t('heroQuiz.keys.next')}
              </button>
              <button type="button" className="notebook-round" onClick={next} disabled={!answered || done} aria-label={t('heroQuiz.keys.next')}>
                <ChevronRightIcon />
              </button>
            </div>

          </div>
        <img className="notebook-accent" src={HOME_ART.accent} alt="" width={84} height={84} />
        </div>
        <div className="monitor-stand" aria-hidden>
          <span className="monitor-neck" />
          <span className="monitor-foot" />
        </div>
      </div>

      <p className="hero-quiz-note">
        <HandArrow />
        {t('hero.tryNote')}
      </p>
    </div>
  );
};
