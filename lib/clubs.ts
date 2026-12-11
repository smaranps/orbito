export const RINGS = [14.5, 20, 26.5];

export type Club = {
  id: string;
  schoolId: string;
  name: string;
  description: string;
  color: string;
  ring: number;
  angle: number;
  createdBy: string;
  leaderIds: string[];
  meetingTime: string;
  location: string
};