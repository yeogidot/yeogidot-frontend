import { travelService } from 'src/apis/services/travel';

export async function findTravelIdForPhoto(photoId: number, token: string) {
  const travelsResponse = await travelService.getTravels(token);
  const travels = travelsResponse.data;

  if (!travels) return null;

  // Fetch travel details concurrently instead of waiting for every trip in order.
  const matchingTravelIds = await Promise.all(
    travels.map(async travel => {
      const response = await travelService.getTravel(travel.travelId, token);
      const hasPhoto = response.data?.days.some(day =>
        day.photos.some(photo => photo.photoId === photoId)
      );

      return hasPhoto ? travel.travelId : null;
    })
  );

  return matchingTravelIds.find(travelId => travelId !== null) ?? null;
}
