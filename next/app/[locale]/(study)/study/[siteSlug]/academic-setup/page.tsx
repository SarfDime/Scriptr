import Projects from '@sanity/icons/Projects'
import { UI_STRINGS_PACK } from '@shared/config/strings'
import { Suspense } from 'react'
import { AcademicSetupPageSkeleton } from '@/components/academics/setup/AcademicSetupPageSkeleton'
import { StudyEnrollForm } from '@/components/academics/setup/StudyEnrollForm'
import { NextLink } from '@/components/common/NextLink'
import { PageLayout } from '@/components/layout/PageLayout'
import { Text } from '@/components/typography/Text'
import { getStudySetupUrl } from '@/lib/academic-routes'
import { getSession } from '@/lib/api/auth-api'
import { getRequestCookieHeader } from '@/lib/api/next-api'
import { languageAlternates } from '@/lib/localized-metadata'
import { getServerStrings } from '@/lib/server-strings'
import { catalogUrl } from '@/lib/study-origin'
import { getStudySiteOrNotFound } from '@/lib/study-site'
import type { StudySiteRouteParams } from '@/types/academics/academics.types'
import type { LocalePageProps } from '@/types/localization.types'

// Academic setup is off for now: uncomment these with the block at the end of
// `AcademicSetupContent`.
// import { AcademicSetupForm } from '@/components/academics/setup/AcademicSetupForm'
// import { StudyEnrollPrompt } from '@/components/academics/setup/StudyEnrollPrompt'
// import { fetchAcademicDetailOrNotFound } from '@/lib/academic-detail-page'
// import { ACADEMIC_PAGE_TAGS } from '@/lib/sanity-tags'
// import { studyDetailQuery } from '@/sanity/queries/academics/study.queries'
// import type { StudyDetail } from '@/types/academics/study.types'

export async function generateMetadata({
  params,
}: LocalePageProps<StudySiteRouteParams>) {
  const { siteSlug, locale } = await params
  const UI_STRINGS = await getServerStrings(UI_STRINGS_PACK, locale)
  const path = getStudySetupUrl(siteSlug, locale)

  return {
    // Academic setup's title, back with its form.
    // title: UI_STRINGS.onboarding.academicSetup.title,
    title: UI_STRINGS.onboarding.academicSetup.enrollFormTitle,
    robots: { index: false, follow: false },
    alternates: {
      canonical: path,
      languages: languageAlternates(path),
    },
  }
}

/**
 * One study's enrollment: where the study's gate sends a reader who holds no
 * profile for it, and where "edit academics" lands. The academic setup form is
 * off, so the page only enrolls; its code and the study read it needs are
 * commented out below `AcademicSetupContent`.
 *
 * It reads the session, unlike the study's own pages: a member of this study
 * sees where the study is instead of an enrollment, and the heading and the
 * answer both differ. The session decides every word on the page, so the page
 * resolves inside a boundary and only the study's chrome around it is
 * prerendered.
 */
export default function AcademicSetupPage({
  params,
}: LocalePageProps<StudySiteRouteParams>) {
  return (
    <Suspense fallback={<AcademicSetupPageSkeleton />}>
      <AcademicSetupContent params={params} />
    </Suspense>
  )
}

async function AcademicSetupContent({
  params,
}: LocalePageProps<StudySiteRouteParams>) {
  const { siteSlug, locale } = await params
  const site = await getStudySiteOrNotFound(siteSlug)
  const UI_STRINGS = await getServerStrings(UI_STRINGS_PACK, locale)
  const cookie = await getRequestCookieHeader()

  // Enroll-only: the account decides the words and the form. Restoring setup
  // means deleting this read and the `return` below, then uncommenting the
  // block at the end of this function.
  const session = await getSession(cookie)

  const viewer = session?.user ?? null
  const hasProfile = Boolean(
    site.dbId && viewer?.selected_study_ids.includes(site.dbId)
  )

  return (
    <PageLayout
      header={{
        greeting: site.name,
        // subtitle:  UI_STRINGS.onboarding.academicSetup.greeting,
        // Academic setup's titles, back with its form.
        // title: hasProfile
        //   ? UI_STRINGS.onboarding.academicSetup.updateTitle
        //   : UI_STRINGS.onboarding.academicSetup.title,
        title: hasProfile
          ? UI_STRINGS.onboarding.academicSetup.enrolledTitle
          : UI_STRINGS.onboarding.academicSetup.enrollFormTitle,
        actions: (
          <NextLink
            href={catalogUrl('/start', locale)}
            className='button button-sm subtle gap-1'
          >
            <Projects />
            {UI_STRINGS.onboarding.academicSetup.setupAnother}
          </NextLink>
        ),
      }}
    >
      {site.dbId ? (
        <StudyEnrollForm
          siteSlug={siteSlug}
          studyId={site.dbId}
          studyName={site.name}
          enrolled={hasProfile}
          signedIn={Boolean(viewer)}
        />
      ) : (
        <Text className='ui-caption'>
          {UI_STRINGS.onboarding.academicSetup.notSynced}
        </Text>
      )}
    </PageLayout>
  )
}

// Academic setup, off for now: uncomment this block and the imports it needs,
// delete the enroll-only `session` read and `return` above, and drop the
// `StudyEnrollForm` import. `viewer` and `hasProfile` stay above, shared by
// both versions.
//   const [study, session] = await Promise.all([
//     fetchAcademicDetailOrNotFound<StudyDetail>({
//       query: studyDetailQuery,
//       params: {
//         universitySlug: site.universitySlug,
//         facultySlug: site.facultySlug,
//         studySlug: site.studySlug,
//       },
//       fetchOrigin: `study-setup-${siteSlug}`,
//       tags: ACADEMIC_PAGE_TAGS.study,
//     }),
//     getSession(cookie),
//   ])
//
//   // Only subjects that exist in the database can carry a completion status,
//   // which is the same filter the onboarding catalog applies.
//   const subjects = (study.subjects ?? []).flatMap((subject) =>
//     subject.dbId
//       ? [
//           {
//             _id: subject._id,
//             dbId: subject.dbId,
//             name: subject.name,
//             year: subject.year,
//             elective: subject.elective,
//           },
//         ]
//       : []
//   )
//
//   // The session carries the account's statuses by database id; the pickers work
//   // in Sanity ids, and the study's own subjects are already here to translate.
//   const completedDbIds = new Set(
//     hasProfile
//       ? viewer?.subjects
//           .filter((subject) => subject.status === 'completed')
//           .map((subject) => subject.subject_id)
//       : []
//   )
//
//   return (
//     <PageLayout
//       header={{
//         greeting: site.name,
//         // subtitle:  UI_STRINGS.onboarding.academicSetup.greeting,
//         title: hasProfile
//           ? UI_STRINGS.onboarding.academicSetup.updateTitle
//           : UI_STRINGS.onboarding.academicSetup.title,
//         actions: (
//           <NextLink
//             href={catalogUrl('/start', locale)}
//             className='button button-sm subtle gap-1'
//           >
//             <Projects />
//             {UI_STRINGS.onboarding.academicSetup.setupAnother}
//           </NextLink>
//         ),
//       }}
//     >
//       {site.dbId ? (
//         <>
//           <StudyEnrollPrompt
//             studyId={site.dbId}
//             studyName={site.name}
//             enrollmentRequired={Boolean(viewer && !hasProfile)}
//           />
//           <AcademicSetupForm
//             siteSlug={siteSlug}
//             studySanityId={site._id}
//             studyId={site.dbId}
//             studyName={site.name}
//             subjects={subjects}
//             hasProfile={hasProfile}
//             accountCompletedSubjectIds={subjects.flatMap((subject) =>
//               completedDbIds.has(subject.dbId) ? [subject._id] : []
//             )}
//           />
//         </>
//       ) : (
//         <Text className='ui-caption'>
//           {UI_STRINGS.onboarding.academicSetup.notSynced}
//         </Text>
//       )}
//     </PageLayout>
//   )
// }
