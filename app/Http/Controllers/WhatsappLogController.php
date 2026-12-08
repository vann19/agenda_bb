<?php
namespace App\Http\Controllers;

use App\Models\WhatsappLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WhatsappLogController extends Controller
{
    public function index(Request $request): Response { $logs = WhatsappLog::with(['activity', 'employee'])->when($request->q, fn ($q, $v) => $q->whereHas('activity', fn ($a) => $a->where('nama_kegiatan', 'like', "%{$v}%"))->orWhereHas('employee', fn ($e) => $e->where('nama', 'like', "%{$v}%")))->latest('created_at')->paginate(15)->withQueryString(); return Inertia::render('welcome', ['logPage' => ['logs' => $logs->through(fn (WhatsappLog $l) => ['id' => $l->id, 'activity' => $l->activity?->nama_kegiatan, 'employee' => $l->employee?->nama, 'phone' => $l->nomor_tujuan, 'status' => $l->status, 'sent_at' => $l->sent_at?->locale('id')->translatedFormat('d M Y, H.i').' WITA'])]]); }
}
