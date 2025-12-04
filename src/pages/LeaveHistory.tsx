import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/StatusBadge';
import { CalendarDays, Plus, FileText } from 'lucide-react';
import { format } from 'date-fns';

interface LeaveRequest {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  adminNotes?: string;
}

const LeaveHistory: React.FC = () => {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchLeaves = async () => {
      try {
        const leavesQuery = query(
          collection(db, 'leaveRequests'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(leavesQuery);
        const leavesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as LeaveRequest[];
        setLeaves(leavesData);
      } catch (error) {
        console.error('Error fetching leaves:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaves();
  }, [user]);

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Leave History</h1>
          <p className="text-muted-foreground mt-1">
            View all your submitted leave requests
          </p>
        </div>
        <Button asChild>
          <Link to="/leave/apply">
            <Plus className="h-4 w-4 mr-2" />
            Apply for Leave
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : leaves.length === 0 ? (
        <Card className="shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No leave requests yet</h3>
            <p className="text-muted-foreground mb-4">
              You haven't submitted any leave requests
            </p>
            <Button asChild>
              <Link to="/leave/apply">Apply for Leave</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {leaves.map((leave) => (
            <Card key={leave.id} className="shadow-card hover:shadow-soft transition-shadow">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                      <CalendarDays className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{leave.type}</h3>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(leave.startDate), 'MMMM d, yyyy')} - {format(new Date(leave.endDate), 'MMMM d, yyyy')}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {calculateDays(leave.startDate, leave.endDate)} day(s)
                      </p>
                      {leave.reason && (
                        <p className="text-sm mt-2 text-foreground/80">
                          {leave.reason}
                        </p>
                      )}
                      {leave.adminNotes && (
                        <p className="text-sm mt-2 text-muted-foreground italic">
                          Admin: {leave.adminNotes}
                        </p>
                      )}
                    </div>
                  </div>
                  <StatusBadge status={leave.status} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default LeaveHistory;
