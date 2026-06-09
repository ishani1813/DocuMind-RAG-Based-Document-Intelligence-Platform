import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Brain, User } from 'lucide-react'
import { formatRelative } from '../../utils/formatters'
import SourcePanel from './SourcePanel'
import clsx from 'clsx'

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3 animate-fade-in">
      <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
        <Brain className="w-3.5 h-3.5 text-white" />
      </div>
      <div className="bg-surface-800 border border-surface-700 rounded-2xl rounded-bl-sm px-4 py-3.5">
        <div className="flex items-center gap-1.5">
          <span className="typing-dot w-1.5 h-1.5 bg-brand-400 rounded-full" />
          <span className="typing-dot w-1.5 h-1.5 bg-brand-400 rounded-full" />
          <span className="typing-dot w-1.5 h-1.5 bg-brand-400 rounded-full" />
        </div>
      </div>
    </div>
  )
}

export { TypingIndicator }

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user'
  const isOptimistic = message._optimistic

  return (
    <div className={clsx(
      'flex items-end gap-2.5 animate-slide-up',
      isUser && 'flex-row-reverse'
    )}>
      {/* Avatar */}
      <div className={clsx(
        'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mb-5',
        isUser ? 'bg-surface-700' : 'bg-brand-600'
      )}>
        {isUser
          ? <User className="w-3.5 h-3.5 text-white" />
          : <Brain className="w-3.5 h-3.5 text-white" />
        }
      </div>

      {/* Bubble + sources */}
      <div className={clsx('max-w-[80%] flex flex-col', isUser ? 'items-end' : 'items-start')}>
        <div className={clsx(
          'px-4 py-3 rounded-2xl text-sm leading-relaxed',
          isUser
            ? 'bg-brand-600 text-white rounded-br-sm'
            : 'bg-surface-800 border border-surface-700 text-surface-100 rounded-bl-sm',
          isOptimistic && 'opacity-70'
        )}>
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose-chat">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Source citations for assistant */}
        {!isUser && message.sources?.length > 0 && (
          <div className="mt-2 w-full">
            <SourcePanel sources={message.sources} />
          </div>
        )}

        {/* Timestamp */}
        <p className={clsx(
          'text-[10px] text-surface-200 mt-1.5 px-1',
          isUser ? 'text-right' : 'text-left'
        )}>
          {formatRelative(message.created_at)}
        </p>
      </div>
    </div>
  )
}
