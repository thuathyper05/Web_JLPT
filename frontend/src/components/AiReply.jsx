import React from 'react';

const labels = /^(Câu tiếng Nhật|Cách đọc|Dịch nghĩa|Đáp án|Lưu ý|Ví dụ):\s*/iu;

export default function AiReply({ text }) {
  if (typeof text !== 'string') return null;

  return <div className="space-y-2 break-words">
    {text.split(/\n\s*\n/).map((paragraph, index) => (
      <p key={index} className="mb-0 whitespace-pre-line">
        {paragraph.split('\n').map((line, lineIndex) => {
          const label = line.match(labels);
          return <React.Fragment key={lineIndex}>
            {lineIndex > 0 && '\n'}
            {label ? <><strong className="font-semibold text-slate-900">{label[1]}:</strong>{' '}{line.slice(label[0].length)}</> : line}
          </React.Fragment>;
        })}
      </p>
    ))}
  </div>;
}
