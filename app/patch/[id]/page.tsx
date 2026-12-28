import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPatch, getPatchNavigation, getAllPatchIds } from '../../../lib/patches';
import PatchDetailClient from './PatchDetailClient';
import { ArticleStructuredData, BreadcrumbStructuredData } from '../../components/StructuredData';
import { replaceEnglishTitles } from '../../utils/textReplacer';
import { getSkillMap } from '../../utils/skillMapService';
import { heroMap } from '../../utils/heroMap';
import { buildCanonicalUrl, DYNAMIC_OG_IMAGE_SIZE, SITE_BRAND_NAME, stripHtml } from '@/lib/site';
import { formatDateKST } from '../../utils/dateFormatter';

interface PageProps {
  params: Promise<{ id: string }>;
}

function extractMentionedHeroes(text: string): Array<{ en: string; ko: string }> {
  if (!text) return [];
  const lower = text.toLowerCase();
  const seenKo = new Set<string>();
  const mentioned: Array<{ en: string; ko: string }> = [];

  for (const [en, ko] of Object.entries(heroMap)) {
    if (seenKo.has(ko)) continue;
    if (text.includes(ko) || lower.includes(en.toLowerCase())) {
      seenKo.add(ko);
      mentioned.push({ en, ko });
    }
  }

  return mentioned;
}

function buildPatchOgImageUrl(title: string, publishedAt: string): string {
  const dateLabel = formatDateKST(publishedAt, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return buildCanonicalUrl(
    `/api/og?type=patch&title=${encodeURIComponent(title)}&date=${encodeURIComponent(dateLabel)}`
  );
}

export async function generateStaticParams() {
  const data = await getAllPatchIds();
  if (!data) return [];
  return data.map((patch: { id: string }) => ({
    id: patch.id,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const patch = await getPatch(resolvedParams.id);
  if (!patch) return {};

  const title = replaceEnglishTitles(patch.title);
  const plainBody = stripHtml(patch.translated_ko || patch.content || '');
  const description = patch.translated_ko
    ? plainBody.substring(0, 160)
    : `${patch.app_name}의 최신 패치노트입니다.`;

  const mentionedHeroes = extractMentionedHeroes(`${title} ${patch.title} ${plainBody}`);
  const canonicalUrl = buildCanonicalUrl(`/patch/${resolvedParams.id}`);
  const ogImageUrl = buildPatchOgImageUrl(title, patch.published_at);

  return {
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    alternates: {
      canonical: canonicalUrl,
    },
    title: { absolute: `${title} | 패치로그` },
    description,
    keywords: [
      "마블 라이벌즈 패치노트",
      "Marvel Rivals patch notes",
      "마블 라이벌즈 한글",
      "히어로 밸런스",
      "스킬 버프",
      "스킬 너프",
      ...mentionedHeroes.slice(0, 12).map((hero) => hero.ko),
    ],
    openGraph: {
      title: `${title} | 마블 라이벌즈 패치로그`,
      description,
      url: canonicalUrl,
      type: 'article',
      publishedTime: patch.published_at,
      siteName: "패치로그",
      images: [
        {
          url: ogImageUrl,
          ...DYNAMIC_OG_IMAGE_SIZE,
          alt: `${title} | 마블 라이벌즈 패치로그`,
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | 마블 라이벌즈 패치로그`,
      description,
      images: [ogImageUrl],
    }
  };
}

export default async function PatchDetailPage({ params }: PageProps) {
  const resolvedParams = await params;
  const patch = await getPatch(resolvedParams.id);

  if (!patch) {
    notFound();
  }

  const navigation = await getPatchNavigation(patch.id, patch.published_at);
  const skillMap = await getSkillMap();

  const patchDetail = {
    ...patch,
  };

  const koTitle = replaceEnglishTitles(patch.title);
  const rawBody = patch.translated_ko || patch.content || '';
  const mentionedHeroes = extractMentionedHeroes(`${koTitle} ${patch.title} ${stripHtml(rawBody)}`);
  const ogImageUrl = buildPatchOgImageUrl(koTitle, patch.published_at);

  return (
    <>
      <ArticleStructuredData
        title={koTitle}
        content={rawBody}
        publishedAt={patch.published_at}
        url={buildCanonicalUrl(`/patch/${patch.id}`)}
        image={ogImageUrl}
        sourceUrl={patch.url}
        mentionedHeroes={mentionedHeroes}
      />
      <BreadcrumbStructuredData
        items={[
          { name: "홈", url: buildCanonicalUrl("/") },
          { name: "패치노트", url: buildCanonicalUrl("/patch") },
          { name: koTitle, url: buildCanonicalUrl(`/patch/${patch.id}`) },
        ]}
      />
      <PatchDetailClient patchDetail={patchDetail} navigation={navigation} skillMap={skillMap} />
    </>
  );
}
