import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Brain, Sparkles, FileText } from 'lucide-react'
import { useChatSessions, useChatMessages } from '../hooks/useChat'
import { useDocuments } from '../hooks/useDocuments'
import MessageBubble, { TypingIndicator } from '../components/chat/MessageBubble'
import ChatInput from '../components/chat/ChatInput'
import SessionList from '../components/chat/SessionList'
import { Spinner } from '../components/ui'
import { Link } from 'react-router-dom'

export default function ChatPage() {
  const { id: sessionId } = useParams()
  const navigate = useNavigate()
  const bottomRef = useRef(null)
  const [selectedDocIds, setSelectedDocIds] = useState([])

  const { sessions, isCreating, createSession, deleteSession } = useChatSessions()
  const { messages, isLoading: loadingMsgs, sendMessage, isSending } = useChatMessages(sessionId)
  const { readyDocs } = useDocuments()

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  const handleNew = async () => {
    const session = await createSession('New Conversation')
    navigate(`/chat/${session.data.id}`)
  }

  const handleDelete = (id) => {
    deleteSession(id)
    if (id === sessionId) navigate('/chat')
  }

  const handleSend = (content) => {
    sendMessage(content, selectedDocIds)
  }

  const toggleDoc = (id) =>
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )

  return (
    <div className="flex h-full overflow-hidden">
      {/* Sessions Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-surface-800 bg-surface-900/50 flex-shrink-0">
        <SessionList
          sessions={sessions}
          activeId={sessionId}
          onNew={handleNew}
          onDelete={handleDelete}
          isCreating={isCreating}
        />
      </aside>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {!sessionId ? (
          /* Welcome screen */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center mb-6 shadow-2xl shadow-brand-900/50">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Chat with your documents</h2>
            <p className="text-surface-200 text-sm max-w-md mb-2">
              Upload PDFs, then ask questions in natural language. Every answer includes
              source citations so you can verify the information.
            </p>

            {readyDocs.length === 0 ? (
              <div className="mt-6 card p-5 text-left max-w-sm">
                <p className="text-sm font-medium text-white mb-1">No documents yet</p>
                <p className="text-xs text-surface-200 mb-3">Upload a PDF first, then start chatting.</p>
                <Link to="/documents" className="btn-primary text-sm">
                  <FileText className="w-4 h-4" />
                  Upload Documents
                </Link>
              </div>
            ) : (
              <button onClick={handleNew} className="btn-primary mt-6 px-6 py-2.5">
                <Sparkles className="w-4 h-4" />
                Start a conversation
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Messages area */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
                {loadingMsgs && (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                )}

                {!loadingMsgs && messages.length === 0 && (
                  <div className="text-center py-16">
                    <Brain className="w-10 h-10 text-surface-200 mx-auto mb-3 opacity-50" />
                    <p className="text-surface-200 text-sm">
                      Ask a question about your documents
                    </p>
                    {readyDocs.length > 0 && (
                      <p className="text-xs text-surface-200 mt-1">
                        {readyDocs.length} document{readyDocs.length !== 1 ? 's' : ''} available
                      </p>
                    )}
                  </div>
                )}

                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}

                {isSending && <TypingIndicator />}
                <div ref={bottomRef} />
              </div>
            </div>

            {/* Input */}
            <ChatInput
              onSend={handleSend}
              isSending={isSending}
              disabled={readyDocs.length === 0}
              readyDocs={readyDocs}
              selectedDocIds={selectedDocIds}
              onDocToggle={toggleDoc}
              onClearDocs={() => setSelectedDocIds([])}
              placeholder={
                readyDocs.length === 0
                  ? 'Upload documents first to start chatting…'
                  : 'Ask a question about your documents…'
              }
            />
          </>
        )}
      </div>
    </div>
  )
}
