"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Hostel } from "@/services/gatepass.service";
import { userService } from "@/services/user.service";
import { useGatepassStore } from "@/store/gatepassStore";
import GatepassPagination from "../GatepassPagination";
import { RowActions, TH, THEAD_CLASS, TableCard, TableEmptyRow, TableLoadingRow, apiError } from "../shared";

type UserOption = {
  id: string;
  name?: string | null;
  userName?: string | null;
  email?: string | null;
  status?: string;
};

function extractUsers(response: any): UserOption[] {
  let data = response?.data?.data ?? response?.data ?? response;

  if (!Array.isArray(data)) {
    data = data?.items ?? data?.users ?? data?.results ?? data?.data ?? [];
  }

  return (data as UserOption[]).filter((user) => user?.id && (!user.status || user.status === "ACTIVE"));
}

function userLabel(user: UserOption) {
  return user.name || user.userName || user.email || user.id;
}

export default function HostelsPanel() {
  const hostels = useGatepassStore((s) => s.hostels);
  const loading = useGatepassStore((s) => s.loading.hostels);
  const fetchHostels = useGatepassStore((s) => s.fetchHostels);
  const createHostel = useGatepassStore((s) => s.createHostel);
  const updateHostel = useGatepassStore((s) => s.updateHostel);
  const removeHostel = useGatepassStore((s) => s.removeHostel);
  const assignHostelUsers = useGatepassStore((s) => s.assignHostelUsers);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const paginatedHostels = hostels.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(hostels.length / pageSize));

    if (page > lastPage) {
      setPage(lastPage);
    }
  }, [hostels.length, page, pageSize]);

  const [housemistresses, setHousemistresses] = useState<UserOption[]>([]);
  const [notificationUsers, setNotificationUsers] = useState<UserOption[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Hostel | null>(null);
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState("");
  const [saving, setSaving] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assigningHostel, setAssigningHostel] = useState<Hostel | null>(null);
  const [housemistressId, setHousemistressId] = useState("");
  const [notificationUserIds, setNotificationUserIds] = useState<string[]>([]);
  const [savingAssignments, setSavingAssignments] = useState(false);

  const [deleting, setDeleting] = useState<Hostel | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    fetchHostels().catch((error) => toast.error(apiError(error, "Could not load the hostels")));

    const loadUsers = async () => {
      try {
        setLoadingUsers(true);

        const [housemistressRes, housemotherRes, maitrenRes] = await Promise.all([
          userService.getAll({ page: 1, limit: 100, role: "HOUSEMISTRESS" }),
          userService.getAll({ page: 1, limit: 100, role: "HOUSEMOTHER" }),
          userService.getAll({ page: 1, limit: 100, role: "HOUSE_MAITREN" }),
        ]);

        setHousemistresses(extractUsers(housemistressRes));

        const recipients = [...extractUsers(housemotherRes), ...extractUsers(maitrenRes)];

        setNotificationUsers(Array.from(new Map(recipients.map((user) => [user.id, user])).values()));
      } catch (error) {
        toast.error(apiError(error, "Could not load hostel users"));
      } finally {
        setLoadingUsers(false);
      }
    };

    void loadUsers();
  }, [fetchHostels]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setCapacity("");
    setOpen(true);
  };

  const openEdit = (hostel: Hostel) => {
    setEditing(hostel);
    setName(hostel.name);
    setCapacity(hostel.capacity > 0 ? String(hostel.capacity) : "");
    setOpen(true);
  };

  const save = async () => {
    if (!name.trim()) {
      toast.error("Enter the hostel name");
      return;
    }

    const capacityNumber = capacity.trim() === "" ? 0 : Number(capacity);

    if (!Number.isInteger(capacityNumber) || capacityNumber < 0) {
      toast.error("Capacity must be a whole number, or empty for no limit");
      return;
    }

    try {
      setSaving(true);

      if (editing) {
        await updateHostel(editing.id, {
          name: name.trim(),
          capacity: capacityNumber,
        });
      } else {
        await createHostel({
          name: name.trim(),
          capacity: capacityNumber,
        });
      }

      toast.success(editing ? "Hostel updated" : "Hostel added");
      setOpen(false);
    } catch (error) {
      toast.error(apiError(error, "Could not save the hostel"));
    } finally {
      setSaving(false);
    }
  };

  const openAssignments = (hostel: Hostel) => {
    const assignedIds = (hostel.assignedUsers ?? []).map((item: any) => item.user?.id ?? item.userId ?? item.id).filter(Boolean) as string[];

    const currentHousemistress = assignedIds.find((id) => housemistresses.some((user) => user.id === id));

    setAssigningHostel(hostel);
    setHousemistressId(currentHousemistress ?? "");
    setNotificationUserIds(assignedIds.filter((id) => notificationUsers.some((user) => user.id === id)));
    setAssignOpen(true);
  };

  const toggleNotificationUser = (userId: string, checked: boolean) => {
    setNotificationUserIds((current) => (checked ? [...current, userId] : current.filter((id) => id !== userId)));
  };

  const saveAssignments = async () => {
    if (!assigningHostel) return;

    if (!housemistressId) {
      toast.error("Assign a Housemistress to this hostel");
      return;
    }

    const userIds = Array.from(new Set([housemistressId, ...notificationUserIds]));

    try {
      setSavingAssignments(true);

      await assignHostelUsers(assigningHostel.id, userIds);
      toast.success("Hostel users assigned");
      setAssignOpen(false);
      setAssigningHostel(null);
    } catch (error) {
      toast.error(apiError(error, "Could not assign hostel users"));
    } finally {
      setSavingAssignments(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;

    try {
      setRemoving(true);
      await removeHostel(deleting.id);
      toast.success("Hostel deleted");
      setDeleting(null);
    } catch (error) {
      toast.error(apiError(error, "Could not delete the hostel"));
    } finally {
      setRemoving(false);
    }
  };

  const unchanged = !!editing && name.trim() === editing.name && capacity.trim() === (editing.capacity > 0 ? String(editing.capacity) : "");

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">Assign one Housemistress to approve requests and Housemother or House Maitren users to receive hostel notifications.</p>

        <Button className="gap-2" onClick={openCreate}>
          <Plus className="size-4" />
          Add hostel
        </Button>
      </div>

      <TableCard>
        <Table>
          <TableHeader className={THEAD_CLASS}>
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${TH} pl-4 sm:pl-6`}>Hostel</TableHead>
              <TableHead className={`${TH} hidden sm:table-cell`}>Students</TableHead>
              <TableHead className={`${TH} hidden md:table-cell`}>Assigned users</TableHead>
              <TableHead className={`${TH} w-14 pr-4 text-right sm:pr-6 md:w-28`}>Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-border/30">
            {loading && hostels.length === 0 ? (
              <TableLoadingRow colSpan={4} />
            ) : hostels.length === 0 ? (
              <TableEmptyRow colSpan={4} title="No hostels yet" text="Add a hostel, then assign its users and link students to it." />
            ) : (
              paginatedHostels.map((hostel) => {
                const studentsText = `${hostel.studentCount}${hostel.capacity > 0 ? ` / ${hostel.capacity}` : ""}`;

                const assignedNames = (hostel.assignedUsers ?? []).map((item: any) => item.user?.name ?? item.name).filter(Boolean);

                return (
                  <TableRow key={hostel.id}>
                    <TableCell className="py-4 pl-4 align-middle sm:pl-6">
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold leading-tight">{hostel.name}</p>
                        <p className="text-sm text-foreground/50 sm:hidden">{studentsText} students</p>
                        <p className="text-xs text-muted-foreground md:hidden">{assignedNames.length ? assignedNames.join(", ") : "No users assigned"}</p>
                      </div>
                    </TableCell>

                    <TableCell className="hidden py-4 align-middle sm:table-cell">{studentsText}</TableCell>

                    <TableCell className="hidden max-w-sm py-4 align-middle md:table-cell">
                      <span className="text-sm text-muted-foreground">{assignedNames.length ? assignedNames.join(", ") : "No users assigned"}</span>
                    </TableCell>

                    <TableCell className="py-4 pr-4 text-right align-top sm:pr-6 md:align-middle">
                      <RowActions
                        actions={[
                          {
                            label: "Assign users",
                            icon: Users,
                            onClick: () => openAssignments(hostel),
                          },
                          {
                            label: "Edit",
                            icon: Pencil,
                            onClick: () => openEdit(hostel),
                          },
                          {
                            label: "Delete",
                            icon: Trash2,
                            danger: true,
                            onClick: () => setDeleting(hostel),
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableCard>

      <GatepassPagination
        page={page}
        pageSize={pageSize}
        total={hostels.length}
        itemLabel="hostels"
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      {/* Create / Edit hostel */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit hostel" : "Add hostel"}</DialogTitle>
            <DialogDescription>{editing ? "Change the hostel name or capacity." : "Create the hostel first. You can assign its users afterwards."}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="hostel-name">Name</Label>
              <Input id="hostel-name" value={name} placeholder="Rose House" onChange={(event) => setName(event.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hostel-capacity">Capacity (optional)</Label>
              <Input id="hostel-capacity" inputMode="numeric" value={capacity} placeholder="Leave empty for no limit" onChange={(event) => setCapacity(event.target.value)} />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving || unchanged} className="gap-2">
              {saving && <Loader2 className="size-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign hostel users */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Assign users</DialogTitle>
            <DialogDescription>{assigningHostel?.name}: select one Housemistress and the users who should receive hostel notifications.</DialogDescription>
          </DialogHeader>

          {loadingUsers ? (
            <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              Loading users...
            </div>
          ) : (
            <div className="max-h-[55vh] space-y-6 overflow-y-auto pr-1">
              <div className="space-y-3">
                <Label>Housemistress — approval authority</Label>
                <Select value={housemistressId} onValueChange={setHousemistressId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Housemistress" />
                  </SelectTrigger>
                  <SelectContent>
                    {housemistresses.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {userLabel(user)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {housemistresses.length === 0 && <p className="text-xs text-muted-foreground">No active users with the HOUSEMISTRESS role were found.</p>}
              </div>

              <div className="space-y-3">
                <Label>Housemother / House Maitren — notifications</Label>

                {notificationUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active Housemother or House Maitren users were found.</p>
                ) : (
                  <div className="space-y-3 rounded-lg border p-3">
                    {notificationUsers.map((user) => (
                      <label key={user.id} className="flex cursor-pointer items-center gap-3 text-sm">
                        <Checkbox checked={notificationUserIds.includes(user.id)} onCheckedChange={(checked) => toggleNotificationUser(user.id, checked === true)} />
                        <span>{userLabel(user)}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)} disabled={savingAssignments}>
              Cancel
            </Button>
            <Button onClick={saveAssignments} disabled={savingAssignments || loadingUsers || !housemistressId} className="gap-2">
              {savingAssignments && <Loader2 className="size-4 animate-spin" />}
              Save assignments
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete hostel */}
      <AlertDialog open={!!deleting} onOpenChange={(next) => !next && setDeleting(null)}>
        <AlertDialogContent className="sm:max-w-105">
          <AlertDialogHeader>
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10">
              <Trash2 className="size-6 text-destructive" />
            </div>

            <AlertDialogTitle className="w-full text-center text-xl">Delete hostel?</AlertDialogTitle>

            <AlertDialogDescription className="text-center wrap-break-word">
              A hostel can only be deleted when no students are linked to it. This action cannot be undone. This will permanently remove{" "}
              <span className="inline-block max-w-60 truncate align-bottom font-semibold text-foreground">{deleting?.name}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel disabled={removing} className="h-11">
              Keep hostel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
              disabled={removing}
              className="h-11 bg-destructive text-white hover:bg-destructive/90"
            >
              {removing ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 size-4" />
                  Delete hostel
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
