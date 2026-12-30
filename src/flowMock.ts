export const Flow = {
  media: {
    getUrl: async ({ mediaId }: { mediaId: string }) => ({ url: mediaId }),
    registerDropTarget: () => () => {},
    select: async () => null,
  },
};