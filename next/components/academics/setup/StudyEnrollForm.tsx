'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Box } from '@/components/common/Box'
import { Button } from '@/components/common/Button'
import { NextLink } from '@/components/common/NextLink'
import { FormContainer } from '@/components/typography/FormContainer'
import { Text } from '@/components/typography/Text'
import { getStudyFeedPath } from '@/lib/academic-routes'
import { addProfileStudy } from '@/lib/api/profile-api'
import { catalogUrl } from '@/lib/study-origin'
import { writeStudySetup } from '@/lib/study-setup-storage'
import { useLocale } from '@/providers/locale/LocaleProvider'
import { useUIStrings } from '@/providers/locale/use-strings'
import { useMyProfileActions } from '@/providers/ProfileProvider'
import { useSession } from '@/providers/SessionProvider'

export type StudyEnrollFormProps = {
  siteSlug: string
  studyId: string
  studyName: string
  /** The server's answer for the first paint; the client session decides after. */
  enrolled: boolean
  signedIn: boolean
}

/**
 * A study's membership while its academic setup form is off: enroll, or — as a
 * guest — sign in first, since membership is what every write inside the study
 * needs. A member sees where the study is instead of a second enrollment, which
 * the API would reject.
 *
 * "Skip for now" writes the browser record the study's gate reads, so a reader
 * who declines is not sent back here on the next page.
 */
export const StudyEnrollForm = ({
  siteSlug,
  studyId,
  studyName,
  enrolled,
  signedIn,
}: StudyEnrollFormProps) => {
  const { locale } = useLocale()
  const ui = useUIStrings()
  const router = useRouter()
  const { session, refresh } = useSession()
  const { reload: reloadProfile } = useMyProfileActions()
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [hasError, setHasError] = useState(false)

  const isSignedIn =
    session.status === 'loading' ? signedIn : session.status === 'authenticated'
  const isEnrolled =
    session.status === 'authenticated'
      ? session.user.selected_study_ids.includes(studyId)
      : enrolled

  // The study's feed: what enrollment unlocks, and where its gate already
  // wanted the reader.
  const studyPath = getStudyFeedPath(siteSlug, locale)

  const skip = () => {
    writeStudySetup(studyId, { dismissedAt: new Date().toISOString() })
    router.push(studyPath)
    router.refresh()
  }

  const enroll = async () => {
    setIsEnrolling(true)
    setHasError(false)
    try {
      await addProfileStudy(studyId)
      // The navbar's study list comes from the shared profile read, which does
      // not re-run while the session stays authenticated.
      await Promise.all([refresh(), reloadProfile()])
      router.push(studyPath)
      router.refresh()
    } catch {
      setHasError(true)
      setIsEnrolling(false)
    }
  }

  if (isEnrolled) {
    return (
      <Box className='ui-stack ui-above'>
        <Text className='ui-body'>
          {ui.onboarding.academicSetup.enrolledBody(studyName)}
        </Text>
        <NextLink
          href={studyPath}
          className='button solid w-full min-h-11 sm:w-auto sm:min-h-0'
        >
          {ui.onboarding.academicSetup.openStudy}
        </NextLink>
      </Box>
    )
  }

  if (!isSignedIn) {
    return (
      <Box className='ui-stack ui-above'>
        <Text className='ui-body'>
          {ui.onboarding.academicSetup.enrollSignInBody}
        </Text>
        <Box className='ui-cluster gap-2'>
          <NextLink
            href={catalogUrl('/auth', locale)}
            className='button solid w-full min-h-11 sm:w-auto sm:min-h-0'
          >
            {ui.navigation.signIn}
          </NextLink>
          <Button
            className='button subtle w-full min-h-11 sm:w-auto sm:min-h-0'
            onClick={skip}
          >
            {ui.onboarding.academicSetup.skip}
          </Button>
        </Box>
      </Box>
    )
  }

  return (
    <FormContainer
      className='ui-stack ui-above'
      onSubmit={(event) => {
        event.preventDefault()
        if (!isEnrolling) enroll()
      }}
    >
      <Text className='ui-body'>
        {ui.onboarding.academicSetup.enrollFormBody(studyName)}
      </Text>
      {hasError && (
        <Text className='ui-label' role='alert'>
          {ui.onboarding.academicSetup.enrollFailed}
        </Text>
      )}
      <Box className='ui-cluster gap-2'>
        <Button
          type='submit'
          className='button solid w-full min-h-11 sm:w-auto sm:min-h-0'
          isLoading={isEnrolling}
          disabled={isEnrolling}
        >
          {ui.onboarding.academicSetup.enrollConfirm}
        </Button>
        <Button
          className='button subtle w-full min-h-11 sm:w-auto sm:min-h-0'
          disabled={isEnrolling}
          onClick={skip}
        >
          {ui.onboarding.academicSetup.skip}
        </Button>
      </Box>
    </FormContainer>
  )
}
