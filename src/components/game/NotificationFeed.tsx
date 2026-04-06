interface Props {
  notifications: string[]
}

export function NotificationFeed({ notifications }: Props) {
  if (notifications.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 w-72 space-y-1 pointer-events-none">
      {notifications.slice(-5).map((msg, i) => (
        <div
          key={i}
          className="bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 text-xs text-surface-300 shadow-lg animate-fade-in"
        >
          {msg}
        </div>
      ))}
    </div>
  )
}
