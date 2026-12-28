import { Share } from 'react-native';

const INVITE_BASE_URL = 'https://tournacent.com/join';

/** Opens the share sheet with an invite. The code comes first so it works without the link. */
export async function shareInvite(challengeName: string, code: string): Promise<void> {
  const message = [
    `I'm challenging you on Tournacent! 🏆`,
    ``,
    `Join my "${challengeName}" challenge and compete for the prize pool.`,
    ``,
    `Your invite code: ${code}`,
    `In the app, go to Browse and tap Enter Code.`,
    ``,
    `Or open: ${INVITE_BASE_URL}/${code}`,
  ].join('\n');

  try {
    await Share.share({ message }, { dialogTitle: 'Invite friends to your challenge' });
  } catch (error) {
    console.error('Share error:', error);
  }
}
