import React from 'react';

interface SplitRevealHeadingProps {
  title?: string;
  reveal?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  /** Extra classes on the heading (the component's own split-title class stays). */
  className?: string;
}

export const SplitRevealHeading: React.FC<SplitRevealHeadingProps> = ({
  title = 'BodySignal',
  reveal = 'EXPLORE THE WHOLE PATTERN',
  as = 'h1',
  className = '',
}) => {
  const HeadingTag = as;

  return (
    <HeadingTag className={`split-title${className ? ` ${className}` : ''}`}>
      {title}
      <span aria-hidden="true">{title}</span>
      <span aria-hidden="true">{title}</span>
      <span aria-hidden="true">{reveal}</span>
    </HeadingTag>
  );
};
