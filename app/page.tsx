'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  RiQuillPenLine,
  RiHistoryLine,
  RiSettings3Line,
  RiSearchLine,
  RiDeleteBinLine,
  RiHashtag,
  RiTrendingUpLine,
  RiCheckLine,
  RiArrowLeftLine,
  RiLoader4Line,
  RiSendPlaneLine,
  RiFileTextLine,
  RiEyeLine,
  RiCloseLine,
  RiLightbulbLine,
  RiSpyLine,
  RiExternalLinkLine,
  RiEditLine,
  RiCheckDoubleLine,
  RiAlertLine,
} from 'react-icons/ri'

// ─── Agent IDs ───
const CONTENT_COORDINATOR_ID = '69996d3e82d9195c9e524bf6'
const POST_SCHEDULER_ID = '69996d57cf2aa167c054753b'

// ─── Interfaces ───
interface TrendingTopic {
  topic: string
  relevance_score: string
  description: string
}

interface KeywordData {
  keyword: string
  search_volume: string
  competition: string
}

interface CompetitorNote {
  competitor: string
  insight: string
}

interface ResearchSummary {
  trending_topics: TrendingTopic[]
  keywords: KeywordData[]
  hashtags: string[]
  competitor_notes: CompetitorNote[]
  engagement_tips: string[]
}

interface DraftScript {
  title: string
  body: string
  character_count: number
  hashtags: string[]
  platform: string
  tone: string
}

interface DraftScriptEditable extends DraftScript {
  id: number
  selected: boolean
  edited: boolean
}

interface ContentCoordinatorResult {
  research_summary: ResearchSummary
  draft_scripts: DraftScript[]
  brand_voice_notes: string
  campaign_summary: string
}

interface PostedTweet {
  script_title: string
  tweet_text: string
  status: string
  tweet_url: string
  posted_at: string
}

interface PostSchedulerResult {
  posted_tweets: PostedTweet[]
  summary: string
}

interface CampaignBrief {
  topic: string
  platform: string
  brandVoice: string
  keywords: string
}

interface Campaign {
  id: string
  topic: string
  platform: string
  brandVoice: string
  keywords: string
  research?: ResearchSummary
  scripts?: DraftScript[]
  brandVoiceNotes?: string
  campaignSummary?: string
  postedTweets?: PostedTweet[]
  postSummary?: string
  status: 'draft' | 'published'
  date: string
}

type Screen = 'studio' | 'review' | 'history' | 'settings'

// ─── LocalStorage helpers ───
const CAMPAIGNS_KEY = 'contentflow_campaigns'

function loadCampaigns(): Campaign[] {
  if (typeof window === 'undefined') return []
  try {
    const saved = localStorage.getItem(CAMPAIGNS_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

function persistCampaigns(campaigns: Campaign[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(campaigns))
  } catch {
    // silently fail
  }
}

// ─── Sample Data ───
const SAMPLE_RESEARCH: ResearchSummary = {
  trending_topics: [
    { topic: 'AI in Marketing', relevance_score: '9.2', description: 'Growing trend of using AI tools for content personalization and automated campaign management.' },
    { topic: 'Short-Form Video Strategy', relevance_score: '8.7', description: 'Brands are shifting budgets to TikTok and Reels with 2x engagement rates.' },
    { topic: 'Community-Led Growth', relevance_score: '7.9', description: 'Building engaged communities is outpacing traditional acquisition channels.' },
  ],
  keywords: [
    { keyword: 'AI content creation', search_volume: '12,000/mo', competition: 'medium' },
    { keyword: 'social media automation', search_volume: '8,400/mo', competition: 'high' },
    { keyword: 'content strategy 2026', search_volume: '5,200/mo', competition: 'low' },
    { keyword: 'brand storytelling', search_volume: '3,100/mo', competition: 'medium' },
  ],
  hashtags: ['#AIMarketing', '#ContentStrategy', '#SocialMediaTips', '#MarketingAutomation', '#BrandGrowth'],
  competitor_notes: [
    { competitor: 'HubSpot', insight: 'Increased AI-focused content by 40% in Q1, emphasizing practical use cases.' },
    { competitor: 'Buffer', insight: 'Launched community-driven content series with 3x higher engagement.' },
  ],
  engagement_tips: [
    'Post during peak hours (9-11 AM EST) for maximum reach on Twitter.',
    'Use thread format for complex topics -- first tweet as hook, rest as value.',
    'Include one data point or statistic per post to boost credibility.',
    'Respond to replies within 30 minutes to improve algorithmic visibility.',
  ],
}

const SAMPLE_SCRIPTS: DraftScriptEditable[] = [
  {
    id: 0,
    title: 'AI Revolution Hook',
    body: 'AI is changing how we create content. Here\'s what smart marketers are doing differently.\n\nThe secret? They\'re not replacing creativity -- they\'re amplifying it.\n\n#AIMarketing #ContentStrategy',
    character_count: 178,
    hashtags: ['#AIMarketing', '#ContentStrategy'],
    platform: 'Twitter',
    tone: 'informative',
    selected: false,
    edited: false,
  },
  {
    id: 1,
    title: 'Data-Driven Thread Opener',
    body: '73% of marketers say AI has improved their content ROI.\n\nBut most are using it wrong.\n\nHere are 3 frameworks that actually work (thread):\n\n#MarketingAutomation',
    character_count: 162,
    hashtags: ['#MarketingAutomation'],
    platform: 'Twitter',
    tone: 'provocative',
    selected: false,
    edited: false,
  },
  {
    id: 2,
    title: 'Community Growth Insight',
    body: 'Stop chasing followers. Start building community.\n\nBrands with engaged communities see 4.2x higher retention rates.\n\nThe shift from audience to community is the biggest marketing trend of 2026.\n\n#BrandGrowth #SocialMediaTips',
    character_count: 231,
    hashtags: ['#BrandGrowth', '#SocialMediaTips'],
    platform: 'Twitter',
    tone: 'inspirational',
    selected: false,
    edited: false,
  },
]

const SAMPLE_CAMPAIGNS: Campaign[] = [
  {
    id: 'sample-1',
    topic: 'AI in Marketing',
    platform: 'Twitter',
    brandVoice: 'Professional and thought-leading',
    keywords: 'AI, marketing automation, content strategy',
    status: 'published',
    date: '2026-02-20T10:30:00Z',
    campaignSummary: 'Generated 3 high-engagement Twitter scripts targeting AI marketing trends.',
  },
  {
    id: 'sample-2',
    topic: 'Sustainable Business Practices',
    platform: 'Twitter',
    brandVoice: 'Authentic and values-driven',
    keywords: 'sustainability, ESG, green business',
    status: 'draft',
    date: '2026-02-19T14:00:00Z',
    campaignSummary: 'Researched sustainability trends and drafted 4 scripts for review.',
  },
]

// ─── Markdown renderer ───
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── Error Boundary ───
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sidebar ───
function Sidebar({
  currentScreen,
  setCurrentScreen,
}: {
  currentScreen: Screen
  setCurrentScreen: (s: Screen) => void
}) {
  const navItems: { id: Screen; label: string; icon: React.ReactNode }[] = [
    { id: 'studio', label: 'Content Studio', icon: <RiQuillPenLine className="w-5 h-5" /> },
    { id: 'history', label: 'Campaign History', icon: <RiHistoryLine className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <RiSettings3Line className="w-5 h-5" /> },
  ]

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[240px] border-r border-border bg-[hsl(var(--sidebar-background))] flex flex-col z-30">
      <div className="p-6 border-b border-border">
        <h1 className="font-serif text-xl font-bold tracking-tight text-foreground">ContentFlow</h1>
        <p className="text-xs text-muted-foreground mt-1 tracking-tight">Social Content Engine</p>
      </div>
      <nav className="flex-1 py-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentScreen(item.id)}
            className={`w-full flex items-center gap-3 px-6 py-3 text-sm tracking-tight transition-colors ${currentScreen === item.id ? 'bg-[hsl(var(--sidebar-accent))] text-foreground font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--sidebar-accent))]'}`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-6 border-t border-border">
        <div className="text-xs text-muted-foreground space-y-2">
          <p className="font-medium text-foreground text-xs mb-2">Agents</p>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 inline-block flex-shrink-0" />
            <span className="truncate">Content Coordinator</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 inline-block flex-shrink-0" />
            <span className="truncate">Post Scheduler</span>
          </div>
        </div>
      </div>
    </aside>
  )
}

// ─── Top Header ───
function TopHeader({
  activeAgentId,
  sampleMode,
  setSampleMode,
}: {
  activeAgentId: string | null
  sampleMode: boolean
  setSampleMode: (v: boolean) => void
}) {
  return (
    <header className="h-14 border-b border-border bg-card flex items-center justify-between px-8">
      <div className="flex items-center gap-3">
        {activeAgentId && (
          <Badge variant="outline" className="text-xs gap-1.5 font-normal">
            <RiLoader4Line className="w-3 h-3 animate-spin" />
            {activeAgentId === CONTENT_COORDINATOR_ID ? 'Content Coordinator' : 'Post Scheduler'}
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-3">
        <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
          Sample Data
        </Label>
        <Switch
          id="sample-toggle"
          checked={sampleMode}
          onCheckedChange={setSampleMode}
        />
      </div>
    </header>
  )
}

// ─── Loading Overlay ───
function GeneratingOverlay({ phase }: { phase: string }) {
  return (
    <div className="absolute inset-0 bg-card/90 z-20 flex flex-col items-center justify-center gap-4">
      <RiLoader4Line className="w-8 h-8 animate-spin text-foreground" />
      <p className="text-sm font-medium tracking-tight">{phase}</p>
      <p className="text-xs text-muted-foreground">This may take up to a minute</p>
    </div>
  )
}

// ─── Content Studio Screen ───
function ContentStudioScreen({
  currentBrief,
  setCurrentBrief,
  isGenerating,
  generatingPhase,
  onGenerate,
  campaigns,
  onViewCampaign,
  sampleMode,
}: {
  currentBrief: CampaignBrief
  setCurrentBrief: React.Dispatch<React.SetStateAction<CampaignBrief>>
  isGenerating: boolean
  generatingPhase: string
  onGenerate: () => void
  campaigns: Campaign[]
  onViewCampaign: (campaign: Campaign) => void
  sampleMode: boolean
}) {
  const displayCampaigns = sampleMode && campaigns.length === 0 ? SAMPLE_CAMPAIGNS : campaigns

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-bold tracking-tight">Content Studio</h2>
        <p className="text-sm text-muted-foreground mt-1">Research trends, generate scripts, and publish to social media.</p>
      </div>

      <Card className="border border-border bg-card relative">
        {isGenerating && <GeneratingOverlay phase={generatingPhase} />}
        <CardHeader>
          <CardTitle className="font-serif text-lg tracking-tight">Campaign Brief</CardTitle>
          <CardDescription className="text-sm">Describe your content topic and preferences. The AI will research trends and write scripts.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="topic" className="text-sm font-medium">Topic *</Label>
            <Input
              id="topic"
              placeholder="e.g., AI in Marketing, Sustainable Business"
              value={currentBrief.topic}
              onChange={(e) => setCurrentBrief(prev => ({ ...prev, topic: e.target.value }))}
              className="bg-background"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="platform" className="text-sm font-medium">Platform</Label>
            <select
              id="platform"
              value={currentBrief.platform}
              onChange={(e) => setCurrentBrief(prev => ({ ...prev, platform: e.target.value }))}
              className="w-full h-10 px-3 border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="Twitter">Twitter / X</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="Instagram">Instagram</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="brand-voice" className="text-sm font-medium">Brand Voice Notes</Label>
            <Textarea
              id="brand-voice"
              placeholder="e.g., Professional but approachable. Data-driven. Avoid jargon."
              value={currentBrief.brandVoice}
              onChange={(e) => setCurrentBrief(prev => ({ ...prev, brandVoice: e.target.value }))}
              rows={3}
              className="bg-background"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="keywords" className="text-sm font-medium">Keywords to Explore</Label>
            <Input
              id="keywords"
              placeholder="e.g., AI, automation, content strategy (comma-separated)"
              value={currentBrief.keywords}
              onChange={(e) => setCurrentBrief(prev => ({ ...prev, keywords: e.target.value }))}
              className="bg-background"
            />
          </div>

          <Separator />

          <Button
            onClick={onGenerate}
            disabled={!currentBrief.topic.trim() || isGenerating}
            className="w-full h-12 text-sm font-medium tracking-tight gap-2"
          >
            {isGenerating ? (
              <>
                <RiLoader4Line className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <RiQuillPenLine className="w-4 h-4" />
                Generate Content
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-lg font-bold tracking-tight">Recent Campaigns</h3>
          <span className="text-xs text-muted-foreground">{displayCampaigns.length} campaign{displayCampaigns.length !== 1 ? 's' : ''}</span>
        </div>

        {displayCampaigns.length === 0 ? (
          <Card className="border border-border bg-card">
            <CardContent className="py-12 text-center">
              <RiFileTextLine className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">Create your first campaign</p>
              <p className="text-xs text-muted-foreground mt-1">Fill in a topic above and click Generate Content.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {displayCampaigns.map((campaign) => (
              <button
                key={campaign.id}
                onClick={() => onViewCampaign(campaign)}
                className="w-full text-left border border-border bg-card p-4 flex items-center justify-between hover:bg-secondary/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-medium tracking-tight truncate">{campaign.topic}</p>
                    <Badge variant={campaign.status === 'published' ? 'default' : 'secondary'} className={`text-xs flex-shrink-0 ${campaign.status === 'published' ? 'bg-green-100 text-green-800 hover:bg-green-100' : ''}`}>
                      {campaign.status === 'published' ? 'Published' : 'Draft'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span>{campaign.platform}</span>
                    <span>{new Date(campaign.date).toLocaleDateString()}</span>
                    {campaign.campaignSummary && (
                      <span className="truncate max-w-[300px]">{campaign.campaignSummary}</span>
                    )}
                  </div>
                </div>
                <RiEyeLine className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-3" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Research Panel ───
function ResearchPanel({ research }: { research: ResearchSummary | null }) {
  if (!research) return null

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-3">
          <RiTrendingUpLine className="w-4 h-4 text-[hsl(var(--accent))]" />
          <h4 className="font-serif text-sm font-bold tracking-tight">Trending Topics</h4>
        </div>
        <div className="space-y-2">
          {Array.isArray(research?.trending_topics) &&
            research.trending_topics.map((t, i) => (
              <Card key={i} className="border border-border bg-card">
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium tracking-tight">{t?.topic ?? 'Unknown'}</p>
                    <Badge variant="outline" className="text-xs flex-shrink-0">{t?.relevance_score ?? '--'}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{t?.description ?? ''}</p>
                </CardContent>
              </Card>
            ))}
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex items-center gap-2 mb-3">
          <RiSearchLine className="w-4 h-4 text-[hsl(var(--accent))]" />
          <h4 className="font-serif text-sm font-bold tracking-tight">Keywords</h4>
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.isArray(research?.keywords) &&
            research.keywords.map((k, i) => (
              <div key={i} className="border border-border bg-secondary px-3 py-1.5">
                <p className="text-xs font-medium">{k?.keyword ?? ''}</p>
                <p className="text-xs text-muted-foreground">{k?.search_volume ?? '--'} / {k?.competition ?? '--'}</p>
              </div>
            ))}
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex items-center gap-2 mb-3">
          <RiHashtag className="w-4 h-4 text-[hsl(var(--accent))]" />
          <h4 className="font-serif text-sm font-bold tracking-tight">Hashtags</h4>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Array.isArray(research?.hashtags) &&
            research.hashtags.map((h, i) => (
              <Badge key={i} variant="secondary" className="text-xs">{h ?? ''}</Badge>
            ))}
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex items-center gap-2 mb-3">
          <RiSpyLine className="w-4 h-4 text-[hsl(var(--accent))]" />
          <h4 className="font-serif text-sm font-bold tracking-tight">Competitor Insights</h4>
        </div>
        <div className="space-y-2">
          {Array.isArray(research?.competitor_notes) &&
            research.competitor_notes.map((c, i) => (
              <div key={i} className="border border-border bg-card p-3">
                <p className="text-xs font-medium">{c?.competitor ?? ''}</p>
                <p className="text-xs text-muted-foreground mt-1">{c?.insight ?? ''}</p>
              </div>
            ))}
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex items-center gap-2 mb-3">
          <RiLightbulbLine className="w-4 h-4 text-[hsl(var(--accent))]" />
          <h4 className="font-serif text-sm font-bold tracking-tight">Engagement Tips</h4>
        </div>
        <ul className="space-y-2">
          {Array.isArray(research?.engagement_tips) &&
            research.engagement_tips.map((tip, i) => (
              <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                <RiCheckLine className="w-3 h-3 mt-0.5 flex-shrink-0 text-green-600" />
                <span>{tip ?? ''}</span>
              </li>
            ))}
        </ul>
      </div>
    </div>
  )
}

// ─── Script Card ───
function ScriptCard({
  script,
  onToggleSelect,
  onUpdateBody,
  onDelete,
}: {
  script: DraftScriptEditable
  onToggleSelect: () => void
  onUpdateBody: (body: string) => void
  onDelete: () => void
}) {
  const charCount = script?.body?.length ?? 0
  const isOverLimit = charCount > 280 && (script?.platform ?? '').toLowerCase() === 'twitter'

  return (
    <Card className="border border-border bg-card">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <Checkbox
              checked={script.selected}
              onCheckedChange={onToggleSelect}
              className="mt-0.5"
            />
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-medium tracking-tight">{script?.title ?? 'Untitled'}</h4>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-xs">{script?.platform ?? 'Twitter'}</Badge>
                <Badge variant="secondary" className="text-xs">{script?.tone ?? 'neutral'}</Badge>
              </div>
            </div>
          </div>
          <button onClick={onDelete} className="text-muted-foreground hover:text-[hsl(var(--accent))] transition-colors p-1">
            <RiDeleteBinLine className="w-4 h-4" />
          </button>
        </div>

        <Textarea
          value={script?.body ?? ''}
          onChange={(e) => onUpdateBody(e.target.value)}
          rows={4}
          className="bg-background text-sm"
        />

        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1">
            {Array.isArray(script?.hashtags) &&
              script.hashtags.map((h, i) => (
                <Badge key={i} variant="secondary" className="text-xs">{h ?? ''}</Badge>
              ))}
          </div>
          <Badge variant={isOverLimit ? 'destructive' : 'outline'} className="text-xs">
            {charCount} / 280
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Content Review Screen ───
function ContentReviewScreen({
  research,
  draftScripts,
  setDraftScripts,
  brandVoiceNotes,
  campaignSummary,
  isPosting,
  postResult,
  onPost,
  onBack,
}: {
  research: ResearchSummary | null
  draftScripts: DraftScriptEditable[]
  setDraftScripts: React.Dispatch<React.SetStateAction<DraftScriptEditable[]>>
  brandVoiceNotes: string
  campaignSummary: string
  isPosting: boolean
  postResult: PostSchedulerResult | null
  onPost: () => void
  onBack: () => void
}) {
  const selectedCount = draftScripts.filter((s) => s.selected).length

  const toggleSelect = (id: number) => {
    setDraftScripts((prev) =>
      prev.map((s) => (s.id === id ? { ...s, selected: !s.selected } : s))
    )
  }

  const updateBody = (id: number, body: string) => {
    setDraftScripts((prev) =>
      prev.map((s) => (s.id === id ? { ...s, body, character_count: body.length, edited: true } : s))
    )
  }

  const deleteScript = (id: number) => {
    setDraftScripts((prev) => prev.filter((s) => s.id !== id))
  }

  const selectAll = () => {
    const allSelected = draftScripts.every((s) => s.selected)
    setDraftScripts((prev) => prev.map((s) => ({ ...s, selected: !allSelected })))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2">
            <RiArrowLeftLine className="w-4 h-4" />
            Back to Brief
          </button>
          <h2 className="font-serif text-2xl font-bold tracking-tight">Content Review</h2>
          <p className="text-sm text-muted-foreground mt-1">Review research insights and edit your draft scripts before publishing.</p>
        </div>
      </div>

      {campaignSummary && (
        <Card className="border border-border bg-card">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">{renderMarkdown(campaignSummary)}</p>
          </CardContent>
        </Card>
      )}

      {brandVoiceNotes && (
        <Card className="border border-border bg-card">
          <CardContent className="p-4 flex items-start gap-3">
            <RiEditLine className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
            <div>
              <p className="text-xs font-medium mb-1">Brand Voice Notes</p>
              <p className="text-xs text-muted-foreground">{brandVoiceNotes}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card className="border border-border bg-card sticky top-6">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base tracking-tight">Research Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-3">
                <ResearchPanel research={research} />
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="font-serif text-base font-bold tracking-tight">Draft Scripts</h3>
              <Badge variant="outline" className="text-xs">{draftScripts.length} script{draftScripts.length !== 1 ? 's' : ''}</Badge>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={selectAll} className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                <RiCheckDoubleLine className="w-3.5 h-3.5" />
                {draftScripts.every((s) => s.selected) ? 'Deselect All' : 'Select All'}
              </button>
            </div>
          </div>

          {draftScripts.length === 0 ? (
            <Card className="border border-border bg-card">
              <CardContent className="py-12 text-center">
                <p className="text-sm text-muted-foreground">No scripts to display.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {draftScripts.map((script) => (
                <ScriptCard
                  key={script.id}
                  script={script}
                  onToggleSelect={() => toggleSelect(script.id)}
                  onUpdateBody={(body) => updateBody(script.id, body)}
                  onDelete={() => deleteScript(script.id)}
                />
              ))}
            </div>
          )}

          <Separator />

          {postResult && (
            <Card className="border border-green-200 bg-green-50">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <RiCheckLine className="w-4 h-4 text-green-600" />
                  <p className="text-sm font-medium text-green-800">Posts Published</p>
                </div>
                <p className="text-xs text-green-700">{postResult?.summary ?? ''}</p>
                {Array.isArray(postResult?.posted_tweets) &&
                  postResult.posted_tweets.map((tweet, i) => (
                    <div key={i} className="border border-green-200 bg-white p-3 space-y-1">
                      <p className="text-xs font-medium">{tweet?.script_title ?? ''}</p>
                      <p className="text-xs text-muted-foreground">{tweet?.tweet_text ?? ''}</p>
                      <div className="flex items-center justify-between mt-2">
                        <Badge variant="outline" className="text-xs bg-green-100 text-green-700">{tweet?.status ?? 'posted'}</Badge>
                        {tweet?.tweet_url && (
                          <a href={tweet.tweet_url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                            View Tweet <RiExternalLinkLine className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}

          <Button
            onClick={onPost}
            disabled={selectedCount === 0 || isPosting}
            className="w-full h-12 text-sm font-medium tracking-tight gap-2"
          >
            {isPosting ? (
              <>
                <RiLoader4Line className="w-4 h-4 animate-spin" />
                Publishing to Twitter...
              </>
            ) : (
              <>
                <RiSendPlaneLine className="w-4 h-4" />
                Schedule & Post ({selectedCount} selected)
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Campaign History Screen ───
function CampaignHistoryScreen({
  campaigns,
  sampleMode,
}: {
  campaigns: Campaign[]
  sampleMode: boolean
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const displayCampaigns = sampleMode && campaigns.length === 0 ? SAMPLE_CAMPAIGNS : campaigns

  const filteredCampaigns = displayCampaigns.filter((c) =>
    (c?.topic ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c?.platform ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold tracking-tight">Campaign History</h2>
        <p className="text-sm text-muted-foreground mt-1">Browse and review all past campaigns.</p>
      </div>

      <div className="relative">
        <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search campaigns by topic or platform..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-background"
        />
      </div>

      {filteredCampaigns.length === 0 ? (
        <Card className="border border-border bg-card">
          <CardContent className="py-12 text-center">
            <RiHistoryLine className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              {searchQuery ? 'No campaigns match your search.' : 'No campaigns yet. Create one in the Content Studio.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="border border-border bg-card">
          <div className="grid grid-cols-[1fr_120px_100px_100px_100px] gap-4 px-5 py-3 border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <span>Campaign</span>
            <span>Date</span>
            <span>Scripts</span>
            <span>Platform</span>
            <span>Status</span>
          </div>
          {filteredCampaigns.map((campaign) => {
            const isExpanded = expandedId === campaign.id
            const scriptsCount = Array.isArray(campaign?.scripts) ? campaign.scripts.length : 0
            return (
              <div key={campaign.id} className="border-b border-border last:border-b-0">
                <button
                  onClick={() => setExpandedId(isExpanded ? null : campaign.id)}
                  className="w-full text-left grid grid-cols-[1fr_120px_100px_100px_100px] gap-4 px-5 py-4 hover:bg-secondary/30 transition-colors items-center"
                >
                  <span className="text-sm font-medium tracking-tight truncate">{campaign?.topic ?? 'Untitled'}</span>
                  <span className="text-xs text-muted-foreground">{new Date(campaign.date).toLocaleDateString()}</span>
                  <span className="text-xs text-muted-foreground">{scriptsCount}</span>
                  <span className="text-xs text-muted-foreground">{campaign?.platform ?? '--'}</span>
                  <Badge variant={campaign.status === 'published' ? 'default' : 'secondary'} className={`text-xs w-fit ${campaign.status === 'published' ? 'bg-green-100 text-green-800 hover:bg-green-100' : ''}`}>
                    {campaign.status === 'published' ? 'Published' : 'Draft'}
                  </Badge>
                </button>
                {isExpanded && (
                  <div className="px-5 pb-5 space-y-4 border-t border-border pt-4 bg-secondary/10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <p className="text-xs font-medium">Brief</p>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p><strong>Topic:</strong> {campaign?.topic ?? ''}</p>
                          <p><strong>Platform:</strong> {campaign?.platform ?? ''}</p>
                          <p><strong>Brand Voice:</strong> {campaign?.brandVoice || 'Default'}</p>
                          <p><strong>Keywords:</strong> {campaign?.keywords || 'None'}</p>
                        </div>
                      </div>
                      {campaign?.campaignSummary && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium">Summary</p>
                          <p className="text-xs text-muted-foreground">{campaign.campaignSummary}</p>
                        </div>
                      )}
                    </div>
                    {Array.isArray(campaign?.scripts) && campaign.scripts.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-medium">Scripts</p>
                        <div className="space-y-2">
                          {campaign.scripts.map((script, si) => (
                            <div key={si} className="border border-border bg-card p-3">
                              <p className="text-xs font-medium">{script?.title ?? 'Untitled'}</p>
                              <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">{script?.body ?? ''}</p>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {Array.isArray(script?.hashtags) && script.hashtags.map((h, hi) => (
                                  <Badge key={hi} variant="secondary" className="text-xs">{h ?? ''}</Badge>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {Array.isArray(campaign?.postedTweets) && campaign.postedTweets.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-medium">Posted Tweets</p>
                        <div className="space-y-2">
                          {campaign.postedTweets.map((tweet, ti) => (
                            <div key={ti} className="border border-border bg-card p-3 flex items-start justify-between">
                              <div>
                                <p className="text-xs font-medium">{tweet?.script_title ?? ''}</p>
                                <p className="text-xs text-muted-foreground mt-1">{tweet?.tweet_text ?? ''}</p>
                              </div>
                              {tweet?.tweet_url && (
                                <a href={tweet.tweet_url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1 flex-shrink-0 ml-3">
                                  <RiExternalLinkLine className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Settings Screen ───
function SettingsScreen() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">Configure your ContentFlow preferences.</p>
      </div>

      <Card className="border border-border bg-card">
        <CardHeader>
          <CardTitle className="font-serif text-base tracking-tight">Agent Configuration</CardTitle>
          <CardDescription className="text-sm">These agents power your content pipeline.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border border-border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium tracking-tight">Content Coordinator</p>
              <Badge variant="outline" className="text-xs">Manager</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Coordinates trend research and script writing sub-agents; aggregates research insights with drafted scripts into a cohesive content package for review.</p>
            <p className="text-xs text-muted-foreground font-mono">ID: {CONTENT_COORDINATOR_ID}</p>
          </div>
          <div className="border border-border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium tracking-tight">Post Scheduler</p>
              <Badge variant="outline" className="text-xs">Independent</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Publishes approved scripts to Twitter; handles post creation after user reviews and approves the generated content.</p>
            <p className="text-xs text-muted-foreground font-mono">ID: {POST_SCHEDULER_ID}</p>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border bg-card">
        <CardHeader>
          <CardTitle className="font-serif text-base tracking-tight">Data Management</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">Campaign data is stored locally in your browser. Clearing your browser data will remove all campaigns.</p>
          <Button
            variant="outline"
            className="text-xs gap-2"
            onClick={() => {
              if (typeof window !== 'undefined') {
                localStorage.removeItem(CAMPAIGNS_KEY)
                window.location.reload()
              }
            }}
          >
            <RiDeleteBinLine className="w-3.5 h-3.5" />
            Clear All Campaign Data
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Main Page ───
export default function Page() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('studio')
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [currentBrief, setCurrentBrief] = useState<CampaignBrief>({
    topic: '',
    platform: 'Twitter',
    brandVoice: '',
    keywords: '',
  })
  const [researchData, setResearchData] = useState<ResearchSummary | null>(null)
  const [draftScripts, setDraftScripts] = useState<DraftScriptEditable[]>([])
  const [brandVoiceNotes, setBrandVoiceNotes] = useState('')
  const [campaignSummary, setCampaignSummary] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatingPhase, setGeneratingPhase] = useState('')
  const [isPosting, setIsPosting] = useState(false)
  const [postResult, setPostResult] = useState<PostSchedulerResult | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [currentCampaignId, setCurrentCampaignId] = useState<string | null>(null)

  // Load campaigns from localStorage
  useEffect(() => {
    setCampaigns(loadCampaigns())
  }, [])

  // Handle sample mode toggling brief
  useEffect(() => {
    if (sampleMode && !currentBrief.topic) {
      setCurrentBrief({
        topic: 'AI in Marketing',
        platform: 'Twitter',
        brandVoice: 'Professional and thought-leading, data-driven',
        keywords: 'AI, marketing automation, content strategy',
      })
    }
    if (!sampleMode && currentBrief.topic === 'AI in Marketing') {
      setCurrentBrief({ topic: '', platform: 'Twitter', brandVoice: '', keywords: '' })
    }
  }, [sampleMode])

  const saveCampaign = useCallback((campaign: Omit<Campaign, 'id'> & { id?: string }) => {
    const newCampaign: Campaign = {
      ...campaign,
      id: campaign.id || Date.now().toString(),
    } as Campaign
    setCampaigns((prev) => {
      const existingIdx = prev.findIndex((c) => c.id === newCampaign.id)
      let updated: Campaign[]
      if (existingIdx >= 0) {
        updated = [...prev]
        updated[existingIdx] = newCampaign
      } else {
        updated = [newCampaign, ...prev]
      }
      persistCampaigns(updated)
      return updated
    })
    return newCampaign.id
  }, [])

  const handleGenerate = async () => {
    if (!currentBrief.topic.trim()) return
    setIsGenerating(true)
    setErrorMsg('')
    setGeneratingPhase('Researching trends and writing scripts...')
    setActiveAgentId(CONTENT_COORDINATOR_ID)
    setPostResult(null)

    const message = `Content Brief:
Topic: ${currentBrief.topic}
Platform: ${currentBrief.platform}
Brand Voice: ${currentBrief.brandVoice || 'Professional and engaging'}
Keywords to explore: ${currentBrief.keywords || 'None specified'}

Please research current trends related to this topic and generate social media scripts optimized for ${currentBrief.platform}.`

    const phaseTimer = setTimeout(() => {
      setGeneratingPhase('Writing scripts and finalizing content...')
    }, 15000)

    const phaseTimer2 = setTimeout(() => {
      setGeneratingPhase('Finalizing content package...')
    }, 35000)

    try {
      const result = await callAIAgent(message, CONTENT_COORDINATOR_ID)

      clearTimeout(phaseTimer)
      clearTimeout(phaseTimer2)

      if (result.success) {
        let data = result?.response?.result
        if (typeof data === 'string') {
          data = parseLLMJson(data)
        }

        const researchSummary: ResearchSummary = {
          trending_topics: Array.isArray(data?.research_summary?.trending_topics) ? data.research_summary.trending_topics : [],
          keywords: Array.isArray(data?.research_summary?.keywords) ? data.research_summary.keywords : [],
          hashtags: Array.isArray(data?.research_summary?.hashtags) ? data.research_summary.hashtags : [],
          competitor_notes: Array.isArray(data?.research_summary?.competitor_notes) ? data.research_summary.competitor_notes : [],
          engagement_tips: Array.isArray(data?.research_summary?.engagement_tips) ? data.research_summary.engagement_tips : [],
        }

        setResearchData(researchSummary)

        const scripts: DraftScriptEditable[] = Array.isArray(data?.draft_scripts)
          ? data.draft_scripts.map((s: any, i: number) => ({
              title: s?.title ?? 'Untitled Script',
              body: s?.body ?? '',
              character_count: typeof s?.character_count === 'number' ? s.character_count : (s?.body?.length ?? 0),
              hashtags: Array.isArray(s?.hashtags) ? s.hashtags : [],
              platform: s?.platform ?? currentBrief.platform,
              tone: s?.tone ?? 'neutral',
              id: i,
              selected: false,
              edited: false,
            }))
          : []

        setDraftScripts(scripts)
        setBrandVoiceNotes(data?.brand_voice_notes ?? '')
        setCampaignSummary(data?.campaign_summary ?? '')

        const campaignId = saveCampaign({
          topic: currentBrief.topic,
          platform: currentBrief.platform,
          brandVoice: currentBrief.brandVoice,
          keywords: currentBrief.keywords,
          research: researchSummary,
          scripts: Array.isArray(data?.draft_scripts) ? data.draft_scripts : [],
          brandVoiceNotes: data?.brand_voice_notes ?? '',
          campaignSummary: data?.campaign_summary ?? '',
          status: 'draft',
          date: new Date().toISOString(),
        })
        setCurrentCampaignId(campaignId)

        setCurrentScreen('review')
      } else {
        setErrorMsg(result?.error ?? result?.response?.message ?? 'Failed to generate content. Please try again.')
      }
    } catch (err) {
      setErrorMsg('An unexpected error occurred. Please try again.')
    } finally {
      clearTimeout(phaseTimer)
      clearTimeout(phaseTimer2)
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }

  const handlePost = async () => {
    const scriptsToPost = draftScripts.filter((s) => s.selected)
    if (scriptsToPost.length === 0) return

    setIsPosting(true)
    setErrorMsg('')
    setActiveAgentId(POST_SCHEDULER_ID)

    const message = `Please publish the following approved scripts to Twitter:

${scriptsToPost.map((s, i) => `Script ${i + 1}: "${s.title}"
Tweet text: ${s.body}
Hashtags: ${Array.isArray(s?.hashtags) ? s.hashtags.join(' ') : ''}`).join('\n\n')}

Post each script as a separate tweet.`

    try {
      const result = await callAIAgent(message, POST_SCHEDULER_ID)

      if (result.success) {
        let data = result?.response?.result
        if (typeof data === 'string') {
          data = parseLLMJson(data)
        }

        const postData: PostSchedulerResult = {
          posted_tweets: Array.isArray(data?.posted_tweets) ? data.posted_tweets : [],
          summary: data?.summary ?? 'Posts have been scheduled.',
        }

        setPostResult(postData)

        // Update campaign status
        if (currentCampaignId) {
          setCampaigns((prev) => {
            const updated = prev.map((c) =>
              c.id === currentCampaignId
                ? { ...c, status: 'published' as const, postedTweets: postData.posted_tweets, postSummary: postData.summary }
                : c
            )
            persistCampaigns(updated)
            return updated
          })
        }
      } else {
        setErrorMsg(result?.error ?? result?.response?.message ?? 'Failed to post. Please try again.')
      }
    } catch (err) {
      setErrorMsg('An unexpected error occurred during posting. Please try again.')
    } finally {
      setIsPosting(false)
      setActiveAgentId(null)
    }
  }

  const handleViewCampaign = (campaign: Campaign) => {
    if (campaign?.research) {
      setResearchData(campaign.research)
    } else {
      setResearchData(null)
    }

    if (Array.isArray(campaign?.scripts)) {
      setDraftScripts(
        campaign.scripts.map((s, i) => ({
          ...s,
          id: i,
          selected: false,
          edited: false,
        }))
      )
    } else {
      setDraftScripts([])
    }

    setBrandVoiceNotes(campaign?.brandVoiceNotes ?? '')
    setCampaignSummary(campaign?.campaignSummary ?? '')
    setCurrentCampaignId(campaign.id)
    setPostResult(
      Array.isArray(campaign?.postedTweets) && campaign.postedTweets.length > 0
        ? { posted_tweets: campaign.postedTweets, summary: campaign?.postSummary ?? '' }
        : null
    )
    setCurrentBrief({
      topic: campaign?.topic ?? '',
      platform: campaign?.platform ?? 'Twitter',
      brandVoice: campaign?.brandVoice ?? '',
      keywords: campaign?.keywords ?? '',
    })
    setCurrentScreen('review')
  }

  const handleBackToBrief = () => {
    setCurrentScreen('studio')
    setPostResult(null)
    setErrorMsg('')
  }

  // Handle sample mode on review screen
  const displayResearch = sampleMode && !researchData ? SAMPLE_RESEARCH : researchData
  const displayScripts = sampleMode && draftScripts.length === 0 ? SAMPLE_SCRIPTS : draftScripts

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <Sidebar currentScreen={currentScreen} setCurrentScreen={setCurrentScreen} />

        <div className="ml-[240px] min-h-screen flex flex-col">
          <TopHeader activeAgentId={activeAgentId} sampleMode={sampleMode} setSampleMode={setSampleMode} />

          <main className="flex-1 p-8">
            {errorMsg && (
              <div className="max-w-4xl mx-auto mb-6 border border-[hsl(var(--accent))] bg-red-50 p-4 flex items-start gap-3">
                <RiAlertLine className="w-4 h-4 text-[hsl(var(--accent))] mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-[hsl(var(--accent))] font-medium">Error</p>
                  <p className="text-xs text-red-700 mt-1">{errorMsg}</p>
                </div>
                <button onClick={() => setErrorMsg('')} className="text-red-400 hover:text-red-600">
                  <RiCloseLine className="w-4 h-4" />
                </button>
              </div>
            )}

            {currentScreen === 'studio' && (
              <ContentStudioScreen
                currentBrief={currentBrief}
                setCurrentBrief={setCurrentBrief}
                isGenerating={isGenerating}
                generatingPhase={generatingPhase}
                onGenerate={handleGenerate}
                campaigns={campaigns}
                onViewCampaign={handleViewCampaign}
                sampleMode={sampleMode}
              />
            )}

            {currentScreen === 'review' && (
              <ContentReviewScreen
                research={currentScreen === 'review' ? displayResearch : researchData}
                draftScripts={currentScreen === 'review' && sampleMode && draftScripts.length === 0 ? displayScripts : draftScripts}
                setDraftScripts={setDraftScripts}
                brandVoiceNotes={brandVoiceNotes}
                campaignSummary={campaignSummary}
                isPosting={isPosting}
                postResult={postResult}
                onPost={handlePost}
                onBack={handleBackToBrief}
              />
            )}

            {currentScreen === 'history' && (
              <CampaignHistoryScreen campaigns={campaigns} sampleMode={sampleMode} />
            )}

            {currentScreen === 'settings' && <SettingsScreen />}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
