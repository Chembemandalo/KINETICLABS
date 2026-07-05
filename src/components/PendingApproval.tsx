import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuthUser } from '../lib/auth';

export function PendingApproval() {
  const navigate = useNavigate();

  useEffect(() => {
    const user = getAuthUser();
    if (!user) {
      navigate('/login', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  return null;
}
