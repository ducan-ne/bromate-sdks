import mime from 'mime'
import * as NodeFSP from 'node:fs/promises'
import * as NodePath from 'node:path'

// Files on the disk of this computer. The transport loads this once there is one, as some places it runs in have no disk.

/** Where a library wants the files that pages download, and whether it looks for each by its id, or its name. */
export type Folder = { readonly path: string; readonly byId: boolean }

const ID = /^[\w-]{1,64}$/

/** Makes the file of a download where the library looks for it. */
export async function openIn(
  folder: Folder,
  { id, filename }: { readonly id: string; readonly filename: string },
): Promise<{ readonly file: NodeFSP.FileHandle; readonly path: string }> {
  // It becomes a name on this computer, and comes from another one.
  if (!ID.test(id)) throw new Error('That is no id of a download')
  await NodeFSP.mkdir(folder.path, { recursive: true })
  return folder.byId ? open(NodePath.join(folder.path, id), 'w') : openNew(folder.path, filename)
}

/** Writes a download. It is there as a whole, or not at all. */
export async function save(
  folder: Folder,
  download: Parameters<typeof openIn>[1],
  body: AsyncIterable<Uint8Array>,
): Promise<void> {
  const { file, path } = await openIn(folder, download)
  try {
    for await (const piece of body) await file.writeFile(piece)
  } catch (error) {
    await NodeFSP.rm(path, { force: true })
    throw error
  } finally {
    await file.close()
  }
}

const open = async (path: string, flags: string) => ({ file: await NodeFSP.open(path, flags), path })

/** What Windows has no names with. The site chose the name, so it is only to be one, and not a way to somewhere. */
const NOT_IN_NAMES = /[\\/:*?"<>|\p{Cc}]/gu
/** What Windows takes for a device, whatever comes after the dot. */
const DEVICE = /^(?:con|prn|aux|nul|com[\d¹²³]|lpt[\d¹²³])(?=\s*(?:\.|$))/i

/** Makes a file with a name, or the next one that is free, as Chrome does. */
async function openNew(folder: string, filename: string) {
  const safe = filename.replace(NOT_IN_NAMES, '_').replace(/^\.+/, '').replace(DEVICE, '_$&')
  const { name, ext } = NodePath.parse(safe || 'download')
  for (let count = 0; ; count++) {
    try {
      return await open(NodePath.join(folder, `${name}${count === 0 ? '' : ` (${count})`}${ext}`), 'wx')
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error
    }
  }
}

/** Of a file, in one message. In base64 it is well below what a message may have. */
const PIECE = 2 * 1024 * 1024

/** What a page has to know of a file. */
export async function about(path: string) {
  const stat = await NodeFSP.stat(path)
  if (stat.isDirectory()) throw new Error(`${path} is a folder. Give the files in it.`)
  return {
    name: NodePath.basename(path),
    type: mime.getType(path) ?? '',
    size: stat.size,
    lastModified: Math.trunc(stat.mtimeMs),
  }
}

/** What is in a file, in base64. */
export async function* pieces(path: string): AsyncGenerator<string> {
  const file = await NodeFSP.open(path)
  try {
    const piece = Buffer.alloc(PIECE)
    for (;;) {
      const { bytesRead } = await file.read(piece, 0, PIECE)
      if (bytesRead === 0) return
      yield piece.toString('base64', 0, bytesRead)
    }
  } finally {
    await file.close()
  }
}
