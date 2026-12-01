'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { Box } from '@/components/common/Box'
import { NextLink } from '@/components/common/NextLink'
import { Text } from '@/components/typography/Text'
import { getStudySetupUrl } from '@/lib/academic-routes'
import {
  EMPTY_STUDY_SETUP,
  readStudySetup,
  type StudySetupRecord,
  subscribeToStudySetup,
} from '@/lib/study-setup-storage'
import { useLocale } from '@/providers/locale/LocaleProvider'
import { useUIStrings } from '@/providers/locale/use-strings'
import { useSession } from '@/providers/SessionProvider'

/** A stable snapshot: `useSyncExternalStore` compares these by identity. */
const toSnapshot = (record: StudySetupRecord) =>
  `${record.completedAt ?? ''}|${record.dismissedAt ?? ''}|${record.subjectIds.length}`

/**
 * Sends a reader who has no academic profile for this study to the study's
 * setup page — unless they dismissed it, in which case it offers the link back
 * instead of doing it again. The box asks for enrollment while the setup form
 * is off.
 *
 * Client-side on purpose: a guest's profile lives in this browser, so the server
 * cannot answer the question, and reading the session here keeps the study pages
 * static instead of paying for a cookie read on every one of them.
 */
export const StudySetupGate = ({
  siteSlug,
  studyId,
}: {
  siteSlug: string
  studyId: string
}) => {
  const { locale } = useLocale()
  const ui = useUIStrings()
  const router = useRouter()
  const { session } = useSession()
  const subscribe = useCallback(
    (listener: () => void) => subscribeToStudySetup(studyId, listener),
    [studyId]
  )
  const snapshot = useSyncExternalStore(
    subscribe,
    () => toSnapshot(readStudySetup(studyId)),
    () => toSnapshot(EMPTY_STUDY_SETUP)
  )
  const record = readStudySetup(studyId)

  const isSignedIn = session.status === 'authenticated'
  const hasAccountProfile =
    isSignedIn && session.user.selected_study_ids.includes(studyId)
  const isReady = session.status !== 'loading'
  const setupPath = getStudySetupUrl(siteSlug, locale)

  const needsSetup =
    isReady &&
    !hasAccountProfile &&
    record.completedAt === null &&
    record.dismissedAt === null

  useEffect(() => {
    if (needsSetup) router.replace(setupPath)
  }, [needsSetup, router, setupPath])

  const showResume =
    isReady &&
    !hasAccountProfile &&
    record.completedAt === null &&
    record.dismissedAt !== null

  if (!showResume) return null

  // `snapshot` is read to subscribe to this study's record; the render itself
  // comes from `record` above, which is the same value.
  return (
    <Box key={snapshot} className='ui-stack ui-above-inside gap-2 p-3'>
      {/* Academic setup's box, back with the form.
      <Text className='ui-body-strong'>
        {ui.onboarding.academicSetup.resumeTitle}
      </Text>
      <Text className='ui-caption'>
        {ui.onboarding.academicSetup.resumeBody}
      </Text>
      <NextLink href={setupPath} className='button button-sm w-fit'>
        {ui.onboarding.academicSetup.resume}
      </NextLink>
      */}
      <Text className='ui-body-strong'>
        {ui.onboarding.academicSetup.enrollResumeTitle}
      </Text>
      <Text className='ui-caption'>
        {ui.onboarding.academicSetup.enrollResumeBody}
      </Text>
      <NextLink href={setupPath} className='button button-sm solid w-fit'>
        {ui.onboarding.academicSetup.enrollResume}
      </NextLink>
    </Box>
  )
}
