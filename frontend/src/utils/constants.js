export const APP_NAME = 'DocuMind'
export const APP_TAGLINE = 'RAG-Based Document Intelligence Platform'

export const MAX_FILE_SIZE_MB = 50
export const ACCEPTED_MIME = { 'application/pdf': ['.pdf'] }

export const DOCUMENT_STATUS = {
  PENDING:    'pending',
  PROCESSING: 'processing',
  READY:      'ready',
  FAILED:     'failed',
}

export const WORKSPACE_ROLES = {
  OWNER:  'owner',
  ADMIN:  'admin',
  MEMBER: 'member',
  VIEWER: 'viewer',
}

export const MESSAGE_ROLE = {
  USER:      'user',
  ASSISTANT: 'assistant',
  SYSTEM:    'system',
}

export const NAV_ITEMS = [
  { to: '/dashboard',  label: 'Dashboard',  icon: 'LayoutDashboard' },
  { to: '/documents',  label: 'Documents',  icon: 'FileText' },
  { to: '/chat',       label: 'Chat',       icon: 'MessageSquare' },
  { to: '/search',     label: 'Search',     icon: 'Search' },
  { to: '/workspaces', label: 'Workspaces', icon: 'Users' },
]

export const DEFAULT_TOP_K = 5
export const MAX_TOP_K     = 20

export const QUERY_KEYS = {
  DOCUMENTS:     'documents',
  CHAT_SESSIONS: 'chatSessions',
  CHAT_MESSAGES: (id) => ['chatMessages', id],
  WORKSPACES:    'workspaces',
  ME:            'me',
}

export const REFETCH_INTERVAL_PROCESSING = 3000
