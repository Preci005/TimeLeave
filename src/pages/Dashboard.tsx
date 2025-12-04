import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/StatusBadge';
import { CalendarDays, Clock, FileText, Plus, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

interface LeaveRequest {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

interface Timesheet {
  id: string;
  weekEnding: string;
  totalHours: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

const Dashboard: React.FC = () => {
  const { profile, user } = useAuth();
  const [recentLeaves, setRecentLeaves] = useState<LeaveRequest[]>([]);
  const [recentTimesheets, setRecentTimesheets] = useState<Timesheet[]>([]);
  const [stats, setStats] = useState({
    pendingLeaves: 0,
    approvedLeaves: 0,
    pendingTimesheets: 0,
  });

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        // Fetch recent leaves
        const leavesQuery = query(
          collection(db, 'leaveRequests'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(3)
        );
        const leavesSnapshot = await getDocs(leavesQuery);
        const leaves = leavesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as LeaveRequest[];
        setRecentLeaves(leaves);

        // Fetch recent timesheets
        const timesheetsQuery = query(
          collection(db, 'timesheets'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(3)
        );
        const timesheetsSnapshot = await getDocs(timesheetsQuery);
        const timesheets = timesheetsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Timesheet[];
        setRecentTimesheets(timesheets);

        // Calculate stats
        const allLeavesSnapshot = await getDocs(
          query(collection(db, 'leaveRequests'), where('userId', '==', user.uid))
        );
        const allTimesheetsSnapshot = await getDocs(
          query(collection(db, 'timesheets'), where('userId', '==', user.uid))
        );

        let pendingLeaves = 0, approvedLeaves = 0, pendingTimesheets = 0;
        allLeavesSnapshot.forEach(doc => {
          const data = doc.data();
          if (data.status === 'pending') pendingLeaves++;
          if (data.status === 'approved') approvedLeaves++;
        });
        allTimesheetsSnapshot.forEach(doc => {
          if (doc.data().status === 'pending') pendingTimesheets++;
        });

        setStats({ pendingLeaves, approvedLeaves, pendingTimesheets });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };

    fetchData();
  }, [user]);

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold">
          Welcome back, {profile?.name?.split(' ')[0]}!
        </h1>
        <p className="text-muted-foreground mt-1">
          Here's an overview of your leave and timesheet activity
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="shadow-card hover:shadow-soft transition-shadow">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <CalendarDays className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">Apply for Leave</h3>
              <p className="text-sm text-muted-foreground">Submit a new leave request</p>
            </div>
            <Button asChild>
              <Link to="/leave/apply">
                <Plus className="h-4 w-4 mr-2" />
                Apply
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-card hover:shadow-soft transition-shadow">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Clock className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">Submit Timesheet</h3>
              <p className="text-sm text-muted-foreground">Log your weekly hours</p>
            </div>
            <Button asChild>
              <Link to="/timesheet">
                <Plus className="h-4 w-4 mr-2" />
                Submit
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="shadow-card">
          <CardHeader className="pb-2">
            <CardDescription>Pending Leaves</CardDescription>
            <CardTitle className="text-3xl text-warning">{stats.pendingLeaves}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-card">
          <CardHeader className="pb-2">
            <CardDescription>Approved Leaves</CardDescription>
            <CardTitle className="text-3xl text-success">{stats.approvedLeaves}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-card">
          <CardHeader className="pb-2">
            <CardDescription>Pending Timesheets</CardDescription>
            <CardTitle className="text-3xl text-warning">{stats.pendingTimesheets}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Leave Requests */}
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">Recent Leave Requests</CardTitle>
              <CardDescription>Your latest leave submissions</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/leave/history">
                View All
                <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentLeaves.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No leave requests yet
              </p>
            ) : (
              <div className="space-y-3">
                {recentLeaves.map((leave) => (
                  <div
                    key={leave.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">{leave.type}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(leave.startDate), 'MMM d')} - {format(new Date(leave.endDate), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <StatusBadge status={leave.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Timesheets */}
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">Recent Timesheets</CardTitle>
              <CardDescription>Your latest timesheet submissions</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/timesheet">
                View All
                <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentTimesheets.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No timesheets submitted yet
              </p>
            ) : (
              <div className="space-y-3">
                {recentTimesheets.map((timesheet) => (
                  <div
                    key={timesheet.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">Week ending {format(new Date(timesheet.weekEnding), 'MMM d, yyyy')}</p>
                      <p className="text-sm text-muted-foreground">
                        {timesheet.totalHours} hours logged
                      </p>
                    </div>
                    <StatusBadge status={timesheet.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
