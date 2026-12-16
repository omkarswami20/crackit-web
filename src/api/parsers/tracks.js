// Maps raw track responses into the exact shape the pages use.
// Missing fields get safe defaults, so a page never crashes on a half-empty response.

const counts = (questions) => ({
  ...questions,
  total: questions?.total ?? 0,
  byType: questions?.byType ?? {},
});

const parseTopic = (topic) => ({ ...topic, description: topic.description ?? '', questions: counts(topic.questions) });

const parseTrack = (track) => ({
  ...track,
  description: track.description ?? '',
  topicCount: track.topicCount ?? track.topics?.length ?? 0,
  questions: counts(track.questions),
  ...(track.topics && { topics: track.topics.map(parseTopic) }),
});

// GET /tracks
export const parseTracks = (data) => ({ ...data, tracks: (data?.tracks ?? []).map(parseTrack) });

// GET /tracks/:slug
export const parseTrackDetail = (data) => ({ ...data, track: parseTrack(data.track) });
