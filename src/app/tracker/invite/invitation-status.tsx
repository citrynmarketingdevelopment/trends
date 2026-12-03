'use client';
import { useEffect, useState } from 'react';
import { recognizeInvite } from './actions';

export function InvitationStatus({recognized,unavailable}:{recognized:string; unavailable:string}) {
  const [valid,setValid] = useState<boolean|null>(null);
  useEffect(() => {
    let active = true;
    recognizeInvite(window.location.hash.slice(1)).then(result => { if (active) setValid(result); })
      .catch(() => { if (active) setValid(false); });
    return () => { active = false; };
  },[]);
  return <p role="status">{valid === null ? '' : valid ? recognized : unavailable}</p>;
}
