import { travelService } from 'src/apis/services/travel';

export async function findTravelIdForPhoto(photoId: number, token: string) {
  const travelsResponse = await travelService.getTravels(token);
  const travels = travelsResponse.data;

  if (!travels) return null;

  // Keep the detail lookups concurrent, but let each request fail independently.
  const results = await Promise.all(
    travels.map(async travel => {
      try {
        const response = await travelService.getTravel(travel.travelId, token);
        const hasPhoto = response.data?.days.some(day =>
          day.photos.some(photo => photo.photoId === photoId)
        );

        return { ok: true as const, travelId: travel.travelId, hasPhoto };
      } catch (error) {
        return { ok: false as const, travelId: travel.travelId, error };
      }
    })
  );

  const matchingTravel = results.find(result => result.ok && result.hasPhoto);
  if (matchingTravel?.ok) return matchingTravel.travelId;

  const failedRequest = results.find(result => !result.ok);
  if (failedRequest && !failedRequest.ok) throw failedRequest.error;

  return null;
}
