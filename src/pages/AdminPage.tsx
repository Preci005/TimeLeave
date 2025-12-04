import React, { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import StatusBadge from '@/components/StatusBadge';
import { CalendarDays, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface LeaveRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  adminNotes?: string;
}

interface Timesheet {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  weekEnding: string;
  totalHours: number;
  signature: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  adminNotes?: string;
}

const AdminPage: React.FC = () => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const leavesQuery = query(collection(db, 'leaveRequests'), orderBy('createdAt', 'desc'));
      const timesheetsQuery = query(collection(db, 'timesheets'), orderBy('createdAt', 'desc'));

      const [leavesSnapshot, timesheetsSnapshot] = await Promise.all([
        getDocs(leavesQuery),
        getDocs(timesheetsQuery),
      ]);

      setLeaves(leavesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as LeaveRequest[]);
      setTimesheets(timesheetsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Timesheet[]);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveAction = async (id: string, status: 'approved' | 'rejected') => {
    setProcessingId(id);
    try {
      await updateDoc(doc(db, 'leaveRequests', id), {
        status,
        adminNotes: adminNotes[id] || '',
        updatedAt: new Date(),
      });
      toast.success(`Leave request ${status}`);
      setLeaves(prev =>
        prev.map(leave =>
          leave.id === id ? { ...leave, status, adminNotes: adminNotes[id] || '' } : leave
        )
      );
    } catch (error) {
      toast.error('Failed to update leave request');
    } finally {
      setProcessingId(null);
    }
  };

  const handleTimesheetAction = async (id: string, status: 'approved' | 'rejected') => {
    setProcessingId(id);
    try {
      await updateDoc(doc(db, 'timesheets', id), {
        status,
        adminNotes: adminNotes[id] || '',
        updatedAt: new Date(),
      });
      toast.success(`Timesheet ${status}`);
      setTimesheets(prev =>
        prev.map(ts =>
          ts.id === id ? { ...ts, status, adminNotes: adminNotes[id] || '' } : ts
        )
      );
    } catch (error) {
      toast.error('Failed to update timesheet');
    } finally {
      setProcessingId(null);
    }
  };

  const pendingLeaves = leaves.filter(l => l.status === 'pending');
  const pendingTimesheets = timesheets.filter(t => t.status === 'pending');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Admin Panel</h1>
        <p className="text-muted-foreground mt-1">
          Review and approve leave requests and timesheets
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="shadow-card">
          <CardHeader className="pb-2">
            <CardDescription>Pending Leave Requests</CardDescription>
            <CardTitle className="text-3xl text-warning">{pendingLeaves.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-card">
          <CardHeader className="pb-2">
            <CardDescription>Pending Timesheets</CardDescription>
            <CardTitle className="text-3xl text-warning">{pendingTimesheets.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="leaves" className="space-y-6">
        <TabsList>
          <TabsTrigger value="leaves" className="gap-2">
            <CalendarDays className="h-4 w-4" />
            Leave Requests ({leaves.length})
          </TabsTrigger>
          <TabsTrigger value="timesheets" className="gap-2">
            <Clock className="h-4 w-4" />
            Timesheets ({timesheets.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="leaves" className="space-y-4">
          {leaves.length === 0 ? (
            <Card className="shadow-card">
              <CardContent className="py-12 text-center text-muted-foreground">
                No leave requests found
              </CardContent>
            </Card>
          ) : (
            leaves.map((leave) => (
              <Card key={leave.id} className="shadow-card">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                        <CalendarDays className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold">{leave.userName}</h3>
                          <StatusBadge status={leave.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">{leave.userEmail}</p>
                        <p className="font-medium mt-2">{leave.type}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(leave.startDate), 'MMM d, yyyy')} - {format(new Date(leave.endDate), 'MMM d, yyyy')}
                        </p>
                        {leave.reason && (
                          <p className="text-sm mt-2">{leave.reason}</p>
                        )}
                      </div>
                    </div>

                    {leave.status === 'pending' && (
                      <div className="flex flex-col gap-3 lg:w-64">
                        <Input
                          placeholder="Admin notes (optional)"
                          value={adminNotes[leave.id] || ''}
                          onChange={(e) =>
                            setAdminNotes({ ...adminNotes, [leave.id]: e.target.value })
                          }
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleLeaveAction(leave.id, 'approved')}
                            disabled={processingId === leave.id}
                            className="flex-1 bg-success hover:bg-success/90"
                          >
                            {processingId === leave.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Approve
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleLeaveAction(leave.id, 'rejected')}
                            disabled={processingId === leave.id}
                            className="flex-1"
                          >
                            {processingId === leave.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <XCircle className="h-4 w-4 mr-1" />
                                Reject
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="timesheets" className="space-y-4">
          {timesheets.length === 0 ? (
            <Card className="shadow-card">
              <CardContent className="py-12 text-center text-muted-foreground">
                No timesheets found
              </CardContent>
            </Card>
          ) : (
            timesheets.map((timesheet) => (
              <Card key={timesheet.id} className="shadow-card">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                        <Clock className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold">{timesheet.userName}</h3>
                          <StatusBadge status={timesheet.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">{timesheet.userEmail}</p>
                        <p className="font-medium mt-2">
                          Week ending {format(new Date(timesheet.weekEnding), 'MMM d, yyyy')}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {timesheet.totalHours} hours logged
                        </p>
                        {timesheet.signature && (
                          <div className="mt-3">
                            <p className="text-xs text-muted-foreground mb-1">Signature:</p>
                            <img
                              src={timesheet.signature}
                              alt="Signature"
                              className="h-16 border rounded bg-card"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {timesheet.status === 'pending' && (
                      <div className="flex flex-col gap-3 lg:w-64">
                        <Input
                          placeholder="Admin notes (optional)"
                          value={adminNotes[timesheet.id] || ''}
                          onChange={(e) =>
                            setAdminNotes({ ...adminNotes, [timesheet.id]: e.target.value })
                          }
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleTimesheetAction(timesheet.id, 'approved')}
                            disabled={processingId === timesheet.id}
                            className="flex-1 bg-success hover:bg-success/90"
                          >
                            {processingId === timesheet.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Approve
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleTimesheetAction(timesheet.id, 'rejected')}
                            disabled={processingId === timesheet.id}
                            className="flex-1"
                          >
                            {processingId === timesheet.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <XCircle className="h-4 w-4 mr-1" />
                                Reject
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminPage;
