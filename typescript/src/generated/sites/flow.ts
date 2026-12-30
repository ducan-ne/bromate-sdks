// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * Google Flow makes videos and images. A project is given by its address or `id`, and a medium, which is one video or image, by its `id`.
 * Making something spends credits of the user: `models()` says how many.
 */
export interface Flow {
  /** How many credits the user has left. */
  credits(): Promise<number>
  /** The models that the user can choose, those for videos first, and what one video or image costs with each. */
  models(): Promise<Model[]>
  /** The user’s projects, the latest first. */
  projects(options?: Paging): Promise<{ projects: Project[]; next: string | null }>
  /** All that is in a project, the latest first: what was made, what is being made, and the images that were uploaded. */
  media(project: string): Promise<Medium[]>
  /** One of them, such as to see whether it is `done`. */
  read(project: string, medium: string): Promise<Medium>
  /** Puts a video or an image that is `done` into the folder of the session: `flow.download(id, 'clip.mp4')`. */
  download(medium: string, path: string): Promise<void>
  /** Changes: makes a project, which only the user sees. */
  createProject(title: string): Promise<Project>
  /**
   * Changes: has Flow make videos in a project, and spends credits. It answers once Flow has begun, with media that are `making`:
   * a video takes a minute or more, and `read` says when it is `done`. Flow’s own form does it in the background.
   */
  createVideo(project: string, prompt: string, options?: VideoOptions): Promise<Made>
  /** Changes: has Flow make images in a project, as `createVideo` does. They are `done` sooner. */
  createImage(project: string, prompt: string, options?: ImageOptions): Promise<Made>
  /** Changes: puts a video of the session into a project. It is `done` once Flow has looked at it, after a minute or more. */
  uploadVideo(project: string, video: string): Promise<Medium>
  /**
   * Changes: has Flow make another video from one of 3 to 15 seconds: the `prompt` says what is to be otherwise in it. It spends credits as
   * `createVideo` does, for each second of the video.
   */
  editVideo(project: string, medium: string, prompt: string): Promise<Made>
  /**
   * Changes: has Flow go on with a video that it made, for 3 to 10 `seconds` and 4 unless given: the `prompt` says what happens next. It
   * spends credits for each of them.
   */
  extendVideo(project: string, medium: string, prompt: string, options?: { seconds?: number }): Promise<Made>
  /**
   * Changes: has Flow make a larger copy of a video that it made, in `1080p` unless given, but not of one that was extended. That costs nothing for one of up to 10 seconds. `4K` needs a
   * larger plan, and costs credits.
   */
  upscale(project: string, medium: string, options?: { resolution?: '1080p' | '4K' }): Promise<Made>
  /**
   * Changes: moves a medium to the trash of its project, with those that Flow keeps together with it, such as its larger copy. It may
   * be in `media` for a few more seconds.
   */
  trash(project: string, medium: string): Promise<void>
}

export interface Paging {
  /** 20 unless given, and 50 at most. */
  limit?: number
  /** Where to go on: `next` of the answer before. */
  after?: string
}

export interface VideoOptions {
  /** The `name` of one of `models()`. The first for videos unless given. */
  model?: string
  /** One of the lengths that the model has. Its shortest unless given. */
  seconds?: number
  /** `720p` unless given. */
  resolution?: '360p' | '720p'
  /** `16:9` unless given. */
  aspect?: '16:9' | '9:16'
  /** How many videos, 4 at most, and each costs the same. One unless given. */
  count?: number
  /** An image of the session that the video begins with. */
  start?: string
  /** One that it ends with. It takes a `start` as well. */
  end?: string
  /** Images of the session whose people, things or style are to be in the video. Not together with `start`. */
  images?: string[]
}

export interface ImageOptions {
  /** The `name` of one of `models()`. The first for images unless given. */
  model?: string
  /** Such as `16:9`, `1:1` or `3:4`. `16:9` unless given. */
  aspect?: string
  /** How many images, 4 at most. One unless given. */
  count?: number
  /** Images of the session to work from. */
  images?: string[]
}

export interface Model {
  name: string
  type: 'video' | 'image'
  /** What one costs. A model for images has no lengths. */
  costs: { seconds: number | null; resolution: string | null; credits: number }[]
}

export interface Project {
  id: string
  url: string
  title: string
  created: string | null
}

export interface Medium {
  id: string
  type: 'video' | 'image'
  /** That of the project’s page: what Flow called it, or the name of the file. */
  title: string
  /** Null: it was uploaded, or is a larger copy. */
  prompt: string | null
  model: string | null
  state: 'making' | 'done' | 'failed'
  created: string | null
  seconds: number | null
  width: number | null
  height: number | null
}

export interface Made {
  media: Medium[]
  /** What Flow said that all of them cost. */
  credits: number | null
}
