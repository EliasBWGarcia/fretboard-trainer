"""Model-free macOS process identity and cancellation helper, called by the runner."""
import ctypes
import errno
import os
import signal
import struct
import subprocess
import sys
import time

lib = ctypes.CDLL('/usr/lib/libproc.dylib', use_errno=True)
# Darwin PROC_PIDUNIQIDENTIFIERINFO (XNU sys/proc_info_private.h).
layout = struct.Struct('=16sQQiiQQ')


def identity(pid):
    buf = ctypes.create_string_buffer(layout.size)
    size = lib.proc_pidinfo(pid, 17, 0, buf, len(buf))
    if size != len(buf):
        if not size and ctypes.get_errno() == errno.ESRCH:
            return None
        raise RuntimeError('identity unavailable')
    _, unique, parent, version, *_ = layout.unpack(buf.raw)
    return unique, parent, version


def signal_identity(pid, version, sig):
    # libproc validates PID and pidversion together at signal delivery.
    token = (ctypes.c_uint32 * 8)(0, 0, 0, 0, 0, pid, 0, version)
    error = lib.proc_signal_with_audittoken(ctypes.byref(token), sig)
    if error not in (0, errno.ESRCH):
        raise RuntimeError('signal failed')


def process_table():
    rows = subprocess.check_output(['/bin/ps', '-axo', 'pid=,ppid=,pgid='], timeout=1)
    return [tuple(map(int, row.split())) for row in rows.splitlines()]


def stop(root, unique):
    known = {root: unique}
    original = identity(root)
    if not original or original[0] != unique:
        raise RuntimeError('tree unavailable before cancellation')
    start = time.monotonic()
    sent = set()
    groups = {root}
    while time.monotonic() - start < 3.2:
        rows = process_table()
        children = {}
        for pid, parent, group in rows:
            children.setdefault(parent, []).append((pid, group))
        pending = list(known)
        visited = set()
        while pending:
            parent = pending.pop()
            if parent in visited:
                continue
            visited.add(parent)
            for pid, group in children.get(parent, []):
                info = identity(pid)
                if info is None:
                    continue
                if info[1] != known[parent] or known.get(pid, info[0]) != info[0]:
                    raise RuntimeError('ambiguous ancestry')
                if pid == group:
                    groups.add(group)
                known[pid] = info[0]
                pending.append(pid)

        sig = signal.SIGTERM if time.monotonic() - start < 0.7 else signal.SIGKILL
        alive = False
        for pid, expected in reversed(list(known.items())):
            info = identity(pid)
            if info is None or info[0] != expected:
                continue
            alive = True
            key = (info[0], info[2], sig)
            if key not in sent:
                signal_identity(pid, info[2], sig)
                sent.add(key)
        if not alive and all(group not in groups for _, _, group in rows):
            return
        time.sleep(0.025)
    raise RuntimeError('termination unconfirmed')


if __name__ == '__main__':
    root_pid = int(sys.argv[2])
    if sys.argv[1] == 'pin':
        info = identity(root_pid)
        if not info or info[1] != identity(os.getppid())[0]:
            sys.exit(1)
        print(info[0])
    else:
        stop(root_pid, int(sys.argv[3]))
