'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import {
  Bot,
  LoaderCircle,
  MessageCircle,
  SendHorizonal,
  Sparkles,
} from 'lucide-react'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { useIsMobile } from '@/components/ui/use-mobile'
import { cn } from '@/lib/utils'

type ChatMessage = {
  id: string
  role: 'assistant' | 'user'
  content: string
}

const initialMessage: ChatMessage = {
  id: 'assistant-welcome',
  role: 'assistant',
  content:
    'Hi, I am the PotholeFix Copilot. Ask me about reporting potholes, tracking complaints, severity levels, dashboard metrics, or how to use this app.',
}

const starterPrompts = [
  'How do I report a pothole correctly?',
  'What do the status labels mean?',
  'How can I track an existing complaint?',
  'Summarize the current pothole situation for me.',
]

function buildMessageId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function AIChatbot() {
  const isMobile = useIsMobile()
  const pathname = usePathname()
  const [isOpen, setIsOpen] = React.useState(false)
  const [input, setInput] = React.useState('')
  const [messages, setMessages] = React.useState<ChatMessage[]>([initialMessage])
  const [error, setError] = React.useState<string | null>(null)
  const [isSending, setIsSending] = React.useState(false)
  const bottomRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isOpen])

  async function submitMessage(messageText: string) {
    const trimmedMessage = messageText.trim()

    if (!trimmedMessage || isSending) {
      return
    }

    const userMessage: ChatMessage = {
      id: buildMessageId(),
      role: 'user',
      content: trimmedMessage,
    }

    const nextMessages = [...messages, userMessage]

    setMessages(nextMessages)
    setInput('')
    setError(null)
    setIsSending(true)
    setIsOpen(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pathname,
          messages: nextMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        }),
      })

      const data = (await response.json()) as {
        reply?: string
        error?: string
      }

      if (!response.ok || typeof data.reply !== 'string') {
        throw new Error(
          data.error ||
            'The assistant could not answer right now. Please try again.',
        )
      }

      const assistantReply = data.reply

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: buildMessageId(),
          role: 'assistant',
          content: assistantReply,
        },
      ])
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'The assistant could not answer right now. Please try again.'

      setError(message)
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: buildMessageId(),
          role: 'assistant',
          content: message,
        },
      ])
    } finally {
      setIsSending(false)
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submitMessage(input)
  }

  function handleTextareaKeyDown(
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) {
    if (event.key !== 'Enter' || event.shiftKey) {
      return
    }

    event.preventDefault()

    if (!input.trim()) {
      return
    }

    void submitMessage(input)
  }

  const trigger = (
    <Button
      size="lg"
      className="fixed right-4 bottom-4 z-40 h-14 rounded-full bg-[linear-gradient(135deg,#0f766e_0%,#1d4ed8_100%)] px-5 text-white shadow-lg shadow-slate-900/20 hover:opacity-95 sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="size-5" />
      Ask AI
    </Button>
  )

  const content = (
    <>
      <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#eff6ff_0%,#f8fafc_48%,#ecfeff_100%)]">
        {isMobile ? (
          <DrawerHeader className="px-5 pb-4">
            <DrawerTitle className="flex items-center gap-2 text-slate-950">
              <Sparkles className="size-4 text-blue-600" />
              PotholeFix Copilot
            </DrawerTitle>
            <DrawerDescription className="text-slate-600">
              Ask anything about reporting, tracking, statuses, or platform
              workflows.
            </DrawerDescription>
          </DrawerHeader>
        ) : (
          <SheetHeader className="px-5 pb-4">
            <SheetTitle className="flex items-center gap-2 text-slate-950">
              <Sparkles className="size-4 text-blue-600" />
              PotholeFix Copilot
            </SheetTitle>
            <SheetDescription className="text-slate-600">
              Ask anything about reporting, tracking, statuses, or platform
              workflows.
            </SheetDescription>
          </SheetHeader>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
        <ScrollArea className="min-h-0 flex-1 pr-3">
          <div className="space-y-4 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-6 shadow-sm',
                  message.role === 'assistant'
                    ? 'mr-auto border border-slate-200 bg-white text-slate-700'
                    : 'ml-auto bg-[linear-gradient(135deg,#1d4ed8_0%,#0f766e_100%)] text-white',
                )}
              >
                <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] opacity-75">
                  {message.role === 'assistant' ? (
                    <>
                      <Bot className="size-3.5" />
                      Assistant
                    </>
                  ) : (
                    'You'
                  )}
                </div>
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            ))}

            {messages.length === 1 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Quick starts
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="rounded-full border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-600 transition hover:border-blue-300 hover:text-blue-700"
                      onClick={() => void submitMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {isSending ? (
              <div className="mr-auto flex max-w-[88%] items-center gap-3 rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                <LoaderCircle className="size-4 animate-spin" />
                Thinking through that...
              </div>
            ) : null}

            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-[1.5rem] border border-slate-200 bg-white p-3 shadow-sm"
        >
          <Textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleTextareaKeyDown}
            placeholder="Ask about pothole reporting, tracking, or app usage..."
            className="min-h-24 resize-none border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Enter sends. Shift+Enter adds a new line.
            </p>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={isSending || !input.trim()}
            >
              {isSending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <SendHorizonal className="size-4" />
              )}
              Send
            </Button>
          </div>
        </form>

        {error ? (
          <p className="mt-3 text-xs text-amber-700">
            Latest error: {error}
          </p>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            Uses Gemini on the server. Add `GEMINI_API_KEY` to enable live
            answers.
          </p>
        )}
      </div>
    </>
  )

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="h-[85vh] border-slate-200">
          {content}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        side="right"
        className="w-full gap-0 border-slate-200 bg-slate-50 p-0 sm:max-w-xl"
      >
        {content}
      </SheetContent>
    </Sheet>
  )
}
