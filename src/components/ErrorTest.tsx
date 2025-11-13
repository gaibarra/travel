import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function ErrorTest() {
  const { user } = useAuth();

  // Test if user object is properly structured
  console.log('ErrorTest - User object:', user);
  console.log('ErrorTest - User type:', typeof user);
  console.log('ErrorTest - User name:', user?.name);
  console.log('ErrorTest - User name type:', typeof user?.name);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Error Test Component</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm">
          <p>User exists: {user ? 'Yes' : 'No'}</p>
          <p>User type: {typeof user}</p>
          <p>User name: {user?.name || 'undefined'}</p>
          <p>User name type: {typeof user?.name}</p>
          <p>Safe name: {user?.name || user?.email || 'No name'}</p>
        </div>
      </CardContent>
    </Card>
  );
}