"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Scenario = { id: string; keywords: string[]; replyVi: string; replyEn: string };

const SCENARIOS: Scenario[] = [
  {
    id: "create",
    keywords: ["tạo request", "create request", "tạo yêu cầu", "làm sao tạo", "how to create", "new request", "tạo đơn"],
    replyVi: `📋 HƯỚNG DẪN TẠO REQUEST CHI TIẾT (TỪNG BƯỚC):

Bước 1 – Vào trang Yêu cầu:
• Trên thanh menu bên trái, chọn "Yêu cầu" (Requests).
• Bạn sẽ thấy danh sách request của mình hoặc toàn bộ (tùy chế độ "Tất cả" / "Của tôi").

Bước 2 – Mở form tạo mới:
• Bấm nút "Tạo request" (màu chính, góc phải màn hình).
• Hệ thống chuyển sang trang tạo request với form đầy đủ.

Bước 3 – Điền thông tin (bắt buộc và tùy chọn):
• Tiêu đề (bắt buộc): Mô tả ngắn gọn, rõ ràng. Ví dụ: "Đơn xin nghỉ phép 2 ngày 15–16/01", "Thanh toán công tác phí tháng 1".
• Mô tả: Chi tiết đầy đủ – lý do, thời gian, địa điểm, số tiền (nếu là chi phí) – để người duyệt có đủ thông tin.
• Loại đơn: Chọn một trong Nghỉ phép (LEAVE), Tăng ca (OVERTIME), Chi phí (EXPENSE) theo quy trình công ty. Mỗi loại gắn với workflow riêng.
• Ngày hạn (nếu có): Chọn ngày cần xử lý hoặc hạn nộp.

Bước 4 – Đính kèm (nếu cần):
• Chỉ người tạo mới thêm/xóa đính kèm được. Có thể thêm Link (URL) hoặc Upload file (hóa đơn, giấy báo nghỉ, v.v.) trong chi tiết request sau khi tạo.

Bước 5 – Gửi request:
• Bấm "Lưu" để lưu nháp (Draft) – có thể sửa lại sau.
• Bấm "Gửi" khi đã điền đủ – request chuyển sang trạng thái Chờ duyệt (PENDING). ADMIN sẽ gán người duyệt cho từng bước theo workflow.

⚠️ Lưu ý: Chỉ người tạo mới được sửa nội dung và thêm đính kèm. Sau khi có bước duyệt, quyền sửa có thể bị khóa tùy cấu hình.`,
    replyEn: `📋 DETAILED REQUEST CREATION GUIDE (STEP BY STEP):

Step 1 – Go to Requests:
• In the left sidebar, click "Requests".
• You will see your requests or all requests (depending on "All" / "Mine" mode).

Step 2 – Open create form:
• Click the "Create request" button (primary color, top right).
• You are taken to the new request form.

Step 3 – Fill in the form (required and optional):
• Title (required): Short, clear description. E.g. "Leave request 15–16 Jan", "Expense reimbursement Jan".
• Description: Full details – reason, dates, amount (for expense) – so approvers have enough context.
• Request type: Choose Leave (LEAVE), Overtime (OVERTIME), or Expense (EXPENSE) as per company workflow.
• Deadline (if any): Select due or target date.

Step 4 – Attachments (optional):
• Only the creator can add or remove attachments. You can add a Link (URL) or Upload files (invoices, leave forms, etc.) in the request detail after creating it.

Step 5 – Submit:
• Click "Save" to keep as Draft – you can edit later.
• Click "Submit" when ready – the request moves to Pending (PENDING). ADMIN will assign approvers for each step per workflow.

⚠️ Note: Only the creator can edit content and add attachments. After a step is approved, edit rights may be locked depending on configuration.`,
  },
  {
    id: "approver",
    keywords: ["ai duyệt", "who approve", "người duyệt", "approver", "quyền duyệt", "ai được duyệt"],
    replyVi: `👥 PHÂN QUYỀN DUYỆT REQUEST – CHI TIẾT:

• REQUESTER (Người tạo đơn):
  Chỉ tạo request, xem trạng thái, sửa request của mình khi còn Nháp hoặc Chờ duyệt và chưa có bước nào duyệt. KHÔNG có quyền duyệt bất kỳ request nào.

• APPROVER (Người duyệt):
  Duyệt hoặc từ chối CHỈ các bước được ADMIN gán cho mình. Vào menu "Duyệt chờ" (Pending approvals) để xem danh sách bước đang chờ mình. Có thể thêm ghi chú khi Duyệt hoặc Từ chối. Có thể thêm đính kèm vào request (trước khi duyệt/từ chối) nếu tính năng được bật.

• ADMIN (Quản trị):
  Toàn quyền: gán người duyệt cho từng bước (Trưởng phòng, Trưởng bộ phận, User cụ thể), quản lý user, quy trình (workflow), tài liệu (docs), duyệt request. Chỉ ADMIN có role "super admin" (admin tổng) mới vào được trang Admin (Users, Workflows, Docs, Audit log).

Quy tắc: Chỉ người được ADMIN gán vào một bước (step) mới duyệt được bước đó. Nhiều bước duyệt tuần tự; một bước từ chối thì cả request chuyển Từ chối.`,
    replyEn: `👥 APPROVAL PERMISSIONS – DETAILED:

• REQUESTER: Can only create requests, view status, and edit their own request while it is Draft or Pending with no step approved yet. CANNOT approve any request.

• APPROVER: Can approve or reject ONLY the steps assigned to them by ADMIN. Use "Pending approvals" in the menu to see steps waiting for you. Can add a note when approving or rejecting. May add attachments to the request before acting (if enabled).

• ADMIN: Full access: assign approvers per step (Manager, Department head, specific user), manage users, workflows, docs, and approve requests. Only ADMIN with "super admin" role can access the Admin area (Users, Workflows, Docs, Audit log).

Rule: Only the user assigned by ADMIN to a step can approve that step. Steps are approved in order; if any step is rejected, the whole request becomes Rejected.`,
  },
  {
    id: "pending",
    keywords: ["pending", "chờ duyệt", "duyệt chờ", "where", "ở đâu", "đơn chờ tôi", "waiting for me"],
    replyVi: `📍 DUYỆT CHỜ – Ở ĐÂU VÀ LÀM GÌ:

• Vào đâu: Trên menu bên trái, chọn "Duyệt chờ" (hoặc "Pending approvals"). Trang này chỉ hiển thị các bước duyệt được gán cho bạn và đang ở trạng thái PENDING.

• Bạn thấy gì: Bảng gồm Số thứ tự, Bước (step), Tiêu đề request, Người duyệt (có thể là "Thay mặt" nếu ủy quyền), Trạng thái (Đang chờ), và cột Hành động.

• Làm gì:
  1) Bấm vào một dòng (tiêu đề) để mở chi tiết request – xem đầy đủ nội dung và đính kèm trước khi quyết định.
  2) Duyệt từng bước: Bấm nút "Duyệt" (hoặc "Từ chối") trên dòng đó. Hệ thống mở ô ghi chú (bắt buộc khi Từ chối, tùy chọn khi Duyệt). Nhập xong rồi xác nhận.
  3) Duyệt nhiều bước cùng lúc: Tích chọn nhiều dòng bằng checkbox, bấm "Duyệt đã chọn" (hoặc "Từ chối đã chọn"). Với "Từ chối đã chọn" bạn cần nhập lý do chung; với "Duyệt đã chọn" có thể nhập ghi chú chung (tùy chọn).

• Lưu ý: Chỉ bước được gán cho bạn mới hiển thị. Bước đã Duyệt/Từ chối sẽ không còn trong danh sách chờ.`,
    replyEn: `📍 PENDING APPROVALS – WHERE AND WHAT TO DO:

• Where: In the left menu, click "Pending approvals". This page shows only steps assigned to you that are PENDING.

• What you see: A table with No., Step, Request title, Approver (may show "On behalf of" if delegated), Status (Pending), and Action.

• What to do:
  1) Click a row (the title) to open the request detail – read full content and attachments before deciding.
  2) Approve/reject one step: Click "Approve" or "Reject" on that row. A note field appears (required for Reject, optional for Approve). Confirm after entering.
  3) Bulk: Check multiple rows, then click "Approve selected" or "Reject selected". For reject you must enter a reason; for approve you can optionally add a note.

• Note: Only steps assigned to you appear. Steps already approved or rejected are no longer in the list.`,
  },
  {
    id: "workflow",
    keywords: ["workflow", "quy trình", "luồng", "flow", "quy trình duyệt"],
    replyVi: `🔄 QUY TRÌNH DUYỆT (WORKFLOW) – ĐẦY ĐỦ:

1) REQUESTER tạo request (chọn loại: Nghỉ phép, Tăng ca, Chi phí). Request có thể lưu Nháp hoặc Gửi ngay.

2) Khi request ở trạng thái Chờ duyệt (PENDING), ADMIN mở chi tiết request, vào phần "Gán người duyệt" (Assign approvers). ADMIN thêm từng bước (step): mỗi bước có thứ tự, loại người duyệt (Trưởng phòng / Trưởng bộ phận / User cụ thể), và (tùy loại) phòng ban hoặc email. Approver phải có role APPROVER hoặc ADMIN.

3) Các bước duyệt chạy tuần tự: Bước 1 → Bước 2 → … Chỉ khi bước trước Đã duyệt thì bước sau mới tới lượt. Người duyệt mỗi bước là người được gán cho bước đó (hoặc người được ủy quyền).

4) Kết quả:
   • Tất cả bước đều Duyệt → Request chuyển Đã duyệt (APPROVED).
   • Bất kỳ bước nào Từ chối → Request chuyển Từ chối (REJECTED). Người tạo có thể xem lý do từ chối trong chi tiết request.

5) Escalation (nếu cấu hình): Bước PENDING quá X ngày có thể gửi nhắc nhở (email/notification) cho approver.

Workflow được cấu hình trong Admin → Quy trình (Workflows): tạo/sửa template theo loại đơn, phòng ban, và các bước duyệt.`,
    replyEn: `🔄 APPROVAL WORKFLOW – FULL FLOW:

1) REQUESTER creates a request (type: Leave, Overtime, Expense). Request can be saved as Draft or submitted.

2) When the request is Pending (PENDING), ADMIN opens the request detail and uses "Assign approvers". ADMIN adds steps: each step has order, approver type (Manager / Department head / Specific user), and (depending on type) department or email. Approvers must have role APPROVER or ADMIN.

3) Steps run in order: Step 1 → Step 2 → … The next step only becomes active after the previous one is approved. The approver for each step is the one assigned (or their delegate).

4) Outcome:
   • All steps approved → Request becomes APPROVED.
   • Any step rejected → Request becomes REJECTED. The creator can see the rejection reason in the request detail.

5) Escalation (if configured): Steps PENDING for more than X days may trigger reminders (email/notification) to the approver.

Workflows are configured in Admin → Workflows: create or edit templates by request type, department, and approval steps.`,
  },
  {
    id: "attachment",
    keywords: ["attachment", "file", "đính kèm", "upload", "thêm file", "link"],
    replyVi: `📎 ĐÍNH KÈM (ATTACHMENTS) – CHI TIẾT:

⚠️ Quyền: Chỉ người tạo request (creator) mới được thêm hoặc xóa đính kèm. Admin và Approver không thể xóa đính kèm; Approver có thể được phép thêm đính kèm (link hoặc file) trước khi duyệt/từ chối – tùy cấu hình.

Cách thêm (với tư cách người tạo):
1. Mở chi tiết request (bấm vào dòng request trong danh sách Yêu cầu, hoặc từ Duyệt chờ nếu bạn là người tạo).
2. Cuộn xuống mục "Attachments" (Đính kèm).
3. Thêm link: Nhập tên (tùy chọn) và URL (bắt buộc, phải http/https), bấm "Add link" (Thêm link).
4. Upload file: Chọn file từ máy (hỗ trợ ảnh, PDF, Word, v.v. theo giới hạn hệ thống), hệ thống upload lên server. Có thể có giới hạn dung lượng (ví dụ 10MB) và số file.

Xóa đính kèm: Chỉ creator (và trong một số cấu hình là Admin) mới thấy nút Xóa bên cạnh từng đính kèm, và chỉ khi request còn ở trạng thái cho phép sửa (Nháp hoặc Chờ duyệt chưa có bước duyệt).

File giúp người duyệt xem tài liệu liên quan (hóa đơn, giấy báo nghỉ, v.v.) khi quyết định Duyệt hay Từ chối.`,
    replyEn: `📎 ATTACHMENTS – DETAILED:

⚠️ Permissions: Only the request creator can add or remove attachments. Admin and Approver cannot delete attachments; Approver may be allowed to add attachments (link or file) before approving/rejecting – depends on configuration.

How to add (as creator):
1. Open the request detail (click the row in Requests, or from Pending approvals if you are the creator).
2. Scroll to the "Attachments" section.
3. Add link: Enter name (optional) and URL (required, must be http/https), click "Add link".
4. Upload file: Select a file (images, PDF, Word, etc. per system limits). The system uploads it. There may be size (e.g. 10MB) and count limits.

Delete: Only the creator (and in some setups Admin) can see the Delete button next to each attachment, and only when the request is still editable (Draft or Pending with no step approved yet).

Attachments help approvers view supporting documents (invoices, leave forms, etc.) when deciding to approve or reject.`,
  },
  {
    id: "assign",
    keywords: ["assign", "gán", "assign approver", "gán người duyệt"],
    replyVi: `👤 GÁN NGƯỜI DUYỆT – CHỈ ADMIN:

• Ai được gán: Chỉ user có role ADMIN mới vào được chi tiết request và thấy phần "Gán người duyệt" (Assign approvers). Approver được gán phải có role APPROVER hoặc ADMIN.

• Cách gán (từng bước):
  1. Mở chi tiết request (bấm vào dòng request trong danh sách Yêu cầu).
  2. Tìm khối "Gán người duyệt": có ô email (hoặc chọn user từ gợi ý), ô ghi chú (tùy chọn), và nút Gán / Thêm bước.
  3. Nhập email người duyệt (hoặc chọn từ dropdown gợi ý theo phòng ban). Bấm Gán để thêm một bước. Lặp lại để thêm nhiều bước theo thứ tự (Bước 1, 2, 3, …).
  4. Hệ thống có thể gợi ý user theo phòng ban của request. Nếu chọn Trưởng phòng/Trưởng bộ phận trong workflow, người duyệt có thể được xác định tự động theo phòng ban.

• Lưu ý: Mỗi bước chỉ một người duyệt (hoặc một người thay mặt khi ủy quyền). Thứ tự bước quyết định thứ tự duyệt.`,
    replyEn: `👤 ASSIGN APPROVERS – ADMIN ONLY:

• Who can assign: Only users with role ADMIN can open the request detail and see "Assign approvers". Assigned approvers must have role APPROVER or ADMIN.

• How to assign (step by step):
  1. Open the request detail (click the request row in the list).
  2. Find the "Assign approvers" block: email field (or select from suggestions), optional note, and Assign / Add step button.
  3. Enter the approver's email (or pick from department-based suggestions). Click Assign to add one step. Repeat to add more steps in order (Step 1, 2, 3, …).
  4. The system may suggest users by the request's department. If the workflow uses Manager/Department head, the approver may be resolved automatically by department.

• Note: Each step has one approver (or one delegate). Step order defines the approval order.`,
  },
  {
    id: "escalation",
    keywords: ["escalation", "nhắc nhở", "timeout", "quá hạn", "reminder"],
    replyVi: `⏰ ESCALATION VÀ NHẮC NHỞ:

• Cơ chế (nếu đã cấu hình): Hệ thống có thể chạy job định kỳ (ví dụ hàng ngày) để kiểm tra các bước duyệt đang ở trạng thái PENDING quá một số ngày (ví dụ 3 ngày). Khi đó hệ thống gửi nhắc nhở tới approver (email, thông báo in-app, hoặc Slack/Teams nếu đã tích hợp).

• Mục đích: Tránh đơn bị treo lâu không ai xử lý; thúc đẩy approver duyệt hoặc từ chối kịp thời.

• Bạn cần làm: Nếu nhận được nhắc nhở, vào "Duyệt chờ", tìm đơn tương ứng, mở chi tiết và thực hiện Duyệt hoặc Từ chối (kèm ghi chú nếu từ chối).`,
    replyEn: `⏰ ESCALATION AND REMINDERS:

• Mechanism (if configured): The system may run a scheduled job (e.g. daily) to find approval steps that have been PENDING for more than a set number of days (e.g. 3). It then sends a reminder to the approver (email, in-app notification, or Slack/Teams if integrated).

• Purpose: Avoid requests being stuck; encourage approvers to approve or reject in time.

• What you do: If you get a reminder, go to "Pending approvals", find the request, open detail and Approve or Reject (with a note if rejecting).`,
  },
  {
    id: "role",
    keywords: ["role", "vai trò", "admin", "approver", "requester", "phân quyền"],
    replyVi: `🎭 VAI TRÒ (ROLE) – ĐẦY ĐỦ:

• REQUESTER (Người tạo đơn):
  – Tạo request, xem danh sách (của mình hoặc tất cả), xem chi tiết, sửa/xóa request của mình khi còn Nháp hoặc Chờ duyệt và chưa có bước duyệt. Có thể thêm đính kèm trong giai đoạn đó. Gửi request (Draft → Pending). KHÔNG duyệt được bước nào.

• APPROVER (Người duyệt):
  – Xem "Duyệt chờ", duyệt hoặc từ chối các bước được gán, thêm ghi chú khi duyệt/từ chối. Có thể được phép thêm đính kèm vào request trước khi duyệt. Có thể ủy quyền (Delegation) cho người khác trong khoảng thời gian vắng mặt. KHÔNG gán được người duyệt, KHÔNG vào Admin.

• ADMIN (Quản trị):
  – Toàn quyền: gán người duyệt, quản lý user (nếu là super admin), quản lý workflow, tài liệu (docs), xem audit log. Chỉ ADMIN có cờ "super admin" (admin tổng) mới truy cập được menu và trang Admin (Users, Workflows, Docs, Audit log).`,
    replyEn: `🎭 ROLES – FULL:

• REQUESTER: Create requests, view list (mine or all), view detail, edit/delete own request while Draft or Pending with no step approved. Can add attachments in that period. Submit request (Draft → Pending). CANNOT approve any step.

• APPROVER: View "Pending approvals", approve or reject assigned steps, add notes when approving/rejecting. May be allowed to add attachments before acting. Can set up Delegation when absent. CANNOT assign approvers or access Admin.

• ADMIN: Full access: assign approvers, manage users (if super admin), workflows, docs, audit log. Only ADMIN with "super admin" flag can access Admin menu and pages (Users, Workflows, Docs, Audit log).`,
  },
  {
    id: "bulk",
    keywords: ["bulk", "duyệt nhiều", "approve selected", "từ chối nhiều", "reject selected"],
    replyVi: `✅ DUYỆT NHIỀU / TỪ CHỐI NHIỀU (BULK):

• Ở đâu: Trang "Duyệt chờ" (Pending approvals). Mỗi dòng có checkbox bên trái (trừ cột số thứ tự và hành động).

• Duyệt nhiều bước cùng lúc:
  1. Tích chọn nhiều dòng (các bước bạn muốn duyệt).
  2. Bấm nút "Duyệt đã chọn" (Approve selected).
  3. Trong hộp thoại có thể nhập ghi chú chung (tùy chọn). Xác nhận.
  4. Hệ thống lần lượt gửi thao tác Duyệt cho từng bước đã chọn (có thể mất vài giây nếu chọn nhiều).

• Từ chối nhiều bước:
  1. Tích chọn các dòng cần từ chối.
  2. Bấm "Từ chối đã chọn" (Reject selected).
  3. Nhập lý do từ chối (bắt buộc) trong hộp thoại. Xác nhận.
  4. Các request tương ứng chuyển sang trạng thái Từ chối.`,
    replyEn: `✅ BULK APPROVE / REJECT:

• Where: "Pending approvals" page. Each row has a checkbox (except the number and action columns).

• Bulk approve:
  1. Check the rows you want to approve.
  2. Click "Approve selected".
  3. In the dialog you can enter an optional note. Confirm.
  4. The system sends Approve for each selected step (may take a few seconds if many).

• Bulk reject:
  1. Check the rows to reject.
  2. Click "Reject selected".
  3. Enter the rejection reason (required) in the dialog. Confirm.
  4. The corresponding requests become Rejected.`,
  },
  {
    id: "reject",
    keywords: ["reject", "từ chối", "how to reject"],
    replyVi: `❌ TỪ CHỐI REQUEST – CHI TIẾT:

• Bước 1: Vào "Duyệt chờ" hoặc mở chi tiết request mà bạn là người duyệt bước hiện tại.

• Bước 2: Tìm bước (step) có trạng thái "Đang chờ duyệt" (PENDING) và được gán cho bạn (tên/email của bạn hoặc "Thay mặt" nếu ủy quyền).

• Bước 3: Bấm nút "Từ chối" (màu đỏ). Hệ thống mở hộp thoại (modal) với ô ghi chú.

• Bước 4: Nhập lý do từ chối (bắt buộc) – ví dụ: "Thiếu chứng từ", "Chưa đúng quy định nội bộ", "Vui lòng bổ sung ngày cụ thể". Ghi chú này sẽ hiển thị cho người tạo đơn trong chi tiết request (phần "Lý do từ chối").

• Bước 5: Bấm xác nhận. Request chuyển sang trạng thái REJECTED. Người tạo có thể xem lý do và (nếu chính sách cho phép) tạo request mới sau khi chỉnh sửa.`,
    replyEn: `❌ REJECTING A REQUEST – DETAILED:

• Step 1: Go to "Pending approvals" or open the request detail where you are the approver for the current step.

• Step 2: Find the step with status "Pending" assigned to you (your name/email or "On behalf of" if delegated).

• Step 3: Click the "Reject" button (red). A dialog opens with a note field.

• Step 4: Enter the rejection reason (required) – e.g. "Missing supporting document", "Does not meet policy", "Please add specific dates". This note is shown to the creator in the request detail as "Rejection reason".

• Step 5: Confirm. The request becomes REJECTED. The creator can see the reason and (if policy allows) create a new request after making changes.`,
  },
  {
    id: "delegation",
    keywords: ["delegation", "ủy quyền", "ủy quyền duyệt", "vắng mặt", "delegate"],
    replyVi: `🔄 ỦY QUYỀN (DELEGATION) – CHI TIẾT:

• Mục đích: Khi bạn (approver) vắng mặt, bạn có thể ủy quyền cho một người khác xử lý đơn thay bạn trong một khoảng thời gian (từ ngày – đến ngày).

• Cách thiết lập:
  1. Vào menu "Ủy quyền" (Delegation).
  2. Chọn tab "Tôi ủy quyền cho" (As delegator).
  3. Bấm "Thêm ủy quyền". Nhập email người được ủy quyền (delegate), chọn "Từ ngày" và "Đến ngày" (không được chọn ngày trong quá khứ; ngày kết thúc phải sau ngày bắt đầu).
  4. Lưu. Trong khoảng thời gian đó, đơn chờ duyệt của bạn sẽ hiển thị cho người được ủy quyền (hoặc cả hai tùy cấu hình); họ có thể Duyệt/Từ chối thay bạn.

• Quy định: Thường chỉ được ủy quyền cho người cùng phòng ban (trừ khi bạn là ADMIN). Có thể sửa hoặc xóa ủy quyền đã tạo (sửa khoảng thời gian, hoặc xóa).`,
    replyEn: `🔄 DELEGATION – DETAILED:

• Purpose: When you (approver) are away, you can delegate to another user to act on your behalf for a period (start date – end date).

• How to set up:
  1. Go to "Delegation" in the menu.
  2. Select "I delegate to" (As delegator).
  3. Click "Add delegation". Enter the delegate's email, choose start and end date (no past dates; end must be after start).
  4. Save. During that period, your pending approvals are visible to the delegate (or both, depending on config); they can Approve/Reject on your behalf.

• Rules: Usually delegation is only to someone in the same department (unless you are ADMIN). You can edit or delete a delegation (change dates or remove).`,
  },
  {
    id: "docs",
    keywords: ["docs", "tài liệu", "documentation", "đọc tài liệu", "business doc"],
    replyVi: `📚 TÀI LIỆU NGHIỆP VỤ (DOCS):

• Ở đâu: Menu "Tài liệu" (Docs) hoặc "Documentation" – trang công khai (đã đăng nhập) liệt kê các bài viết do Admin đăng.

• Nội dung: Giới thiệu công ty, chính sách bảo mật, chính sách sử dụng hệ thống, hướng dẫn người dùng mới (tạo/gửi đơn), hướng dẫn người duyệt, các loại đơn và quy định, quy định mật khẩu, FAQ, v.v. Mỗi bài có tiêu đề, slug, và nội dung (có thể dài). Chỉ bài ở trạng thái "Hiển thị" (active) mới hiện trên trang Docs.

• Ai quản lý: Chỉ Admin (super admin) vào Admin → Tài liệu để tạo/sửa/bật/tắt/xóa bài. Người dùng thường chỉ đọc.`,
    replyEn: `📚 BUSINESS DOCUMENTATION (DOCS):

• Where: "Docs" or "Documentation" in the menu – a page listing articles published by Admin (after login).

• Content: Company intro, privacy/security policy, system use policy, new user guide (create/submit request), approver guide, request types and rules, password policy, FAQ, etc. Each article has title, slug, and body (can be long). Only "Visible" (active) articles appear.

• Who manages: Only Admin (super admin) uses Admin → Docs to create, edit, activate, deactivate, or delete articles. Regular users only read.`,
  },
  {
    id: "profile",
    keywords: ["profile", "hồ sơ", "thông tin cá nhân", "đổi mật khẩu", "avatar"],
    replyVi: `👤 HỒ SƠ VÀ THÔNG TIN CÁ NHÂN:

• Vào đâu: Menu "Hồ sơ" (Profile) hoặc biểu tượng user góc phải – trang cho phép xem và sửa thông tin cá nhân (tên, email, số điện thoại, ngày sinh, giới tính, địa chỉ, ngôn ngữ, avatar, v.v.). ADMIN có thể chỉnh phòng ban, chức danh.

• Đổi mật khẩu: Trong trang hồ sơ thường có mục "Đổi mật khẩu": nhập mật khẩu hiện tại, mật khẩu mới, xác nhận mật khẩu mới. Mật khẩu mới thường tối thiểu 6 ký tự (khuyến nghị mạnh hơn). Chỉ tài khoản của mình mới đổi được qua đây; Admin có thể đặt lại mật khẩu cho user khác trong Admin → Users.

• Avatar: Có thể tải ảnh đại diện lên (JPEG/PNG/GIF/WebP, giới hạn dung lượng theo hệ thống).`,
    replyEn: `👤 PROFILE AND PERSONAL INFO:

• Where: "Profile" in the menu or user icon – page to view and edit personal info (name, email, phone, date of birth, gender, address, language, avatar, etc.). ADMIN can edit department, job title.

• Change password: In profile, look for "Change password": enter current password, new password, confirm. New password usually at least 6 characters (stronger recommended). Only your own account can change here; Admin can reset others' passwords in Admin → Users.

• Avatar: You can upload a profile picture (JPEG/PNG/GIF/WebP, size limit per system).`,
  },
  {
    id: "admin",
    keywords: ["admin", "quản trị", "admin tổng", "super admin"],
    replyVi: `🔐 ADMIN VÀ SUPER ADMIN:

• Trang Admin (Users, Workflows, Docs, Audit log) chỉ dành cho user có role ADMIN và có cờ "super admin" (admin tổng). Nếu bạn đăng nhập là ADMIN nhưng không phải super admin, bạn sẽ bị chuyển hướng (ví dụ về Dashboard) khi truy cập /admin.

• Trong Admin:
  – Users: Xem/sửa/xóa (soft delete) user, đổi role, bật/tắt tài khoản, reset mật khẩu, tạo user mới. Chỉ super admin mới vào được.
  – Workflows: Tạo/sửa workflow template theo loại đơn, phòng ban, các bước duyệt (Trưởng phòng, Trưởng bộ phận, User, v.v.).
  – Docs: Tạo/sửa bài tài liệu (tiêu đề, slug, nội dung), bật/tắt hiển thị, xóa (sau khi tắt).
  – Audit log: Xem nhật ký thao tác (theo từng khu vực Workflow, Doc, User, Delegation hoặc tất cả), có nút "Xem thêm" để tải thêm, và có thể xem chi tiết (IP, User-Agent) khi mở rộng dòng.`,
    replyEn: `🔐 ADMIN AND SUPER ADMIN:

• The Admin area (Users, Workflows, Docs, Audit log) is only for users with role ADMIN and the "super admin" flag. If you are ADMIN but not super admin, you will be redirected (e.g. to Dashboard) when accessing /admin.

• In Admin:
  – Users: View/edit/delete (soft delete) users, change role, activate/deactivate, reset password, create user. Super admin only.
  – Workflows: Create/edit workflow templates by request type, department, approval steps (Manager, Department head, User, etc.).
  – Docs: Create/edit doc articles (title, slug, content), activate/deactivate, delete (after deactivating).
  – Audit log: View action logs (by Workflow, Doc, User, Delegation or all), "View more" to load more, expand row for details (IP, User-Agent).`,
  },
  {
    id: "status",
    keywords: ["status", "trạng thái", "draft", "pending", "approved", "rejected"],
    replyVi: `📊 TRẠNG THÁI REQUEST (STATUS):

• DRAFT (Nháp): Request mới tạo chưa gửi. Người tạo có thể sửa, thêm đính kèm, xóa, hoặc bấm Gửi để chuyển sang PENDING.

• PENDING (Chờ duyệt): Đã gửi; đang chờ các bước duyệt. ADMIN gán người duyệt; approver xử lý từng bước. Người tạo có thể vẫn sửa/xóa trong một số trường hợp (trước khi có bước nào duyệt – tùy cấu hình).

• APPROVED (Đã duyệt): Tất cả bước đã duyệt. Request hoàn tất.

• REJECTED (Từ chối): Có ít nhất một bước bị từ chối. Người tạo có thể xem lý do và (nếu được) tạo request mới.

• CANCELLED (Đã hủy): Request bị hủy (nếu tính năng hủy được bật).

Trong danh sách Yêu cầu bạn có thể lọc theo trạng thái để tìm nhanh.`,
    replyEn: `📊 REQUEST STATUS:

• DRAFT: New request not yet submitted. Creator can edit, add attachments, delete, or Submit to move to PENDING.

• PENDING: Submitted; waiting for approval steps. ADMIN assigns approvers; approvers act on each step. Creator may still edit in some cases (before any step is approved – depends on config).

• APPROVED: All steps approved. Request complete.

• REJECTED: At least one step rejected. Creator can see the reason and (if allowed) create a new request.

• CANCELLED: Request was cancelled (if cancellation is enabled).

In the Requests list you can filter by status.`,
  },
  {
    id: "hello",
    keywords: ["hello", "hi", "xin chào", "chào", "hey"],
    replyVi: "Xin chào! Tôi là trợ lý hướng dẫn hệ thống phê duyệt đơn. Bạn có thể chọn một trong các câu hỏi nhanh bên dưới hoặc gõ câu hỏi của bạn (ví dụ: tạo request, ai duyệt, ủy quyền, tài liệu, admin, trạng thái, v.v.).",
    replyEn: "Hello! I'm the guide for the approval system. You can select a quick question below or type your own (e.g. create request, who approves, delegation, docs, admin, status, etc.).",
  },
  {
    id: "help",
    keywords: ["help", "hướng dẫn", "gợi ý", "làm gì"],
    replyVi: `Gợi ý câu hỏi bạn có thể hỏi:
• Tạo request / Create request
• Ai duyệt? / Who approves?
• Duyệt chờ ở đâu? / Where are pending approvals?
• Workflow / Quy trình duyệt
• Đính kèm file / Attachments
• Gán người duyệt / Assign approvers
• Escalation / Nhắc nhở
• Vai trò (role) / Phân quyền
• Duyệt nhiều / Bulk approve
• Từ chối / Reject
• Ủy quyền / Delegation
• Tài liệu / Docs
• Hồ sơ / Profile
• Admin / Super admin
• Trạng thái request / Status

Bạn cũng có thể xem trang "Tài liệu" (Docs) để đọc hướng dẫn đầy đủ.`,
    replyEn: `Suggested questions you can ask:
• Create request
• Who approves?
• Where are pending approvals?
• Workflow
• Attachments
• Assign approvers
• Escalation
• Roles
• Bulk approve
• Reject
• Delegation
• Docs
• Profile
• Admin / Super admin
• Request status

You can also read the "Docs" page for full documentation.`,
  },
];

const QUICK_OPTION_KEYS = [
  { value: "create", labelKey: "chatbot.quickCreate" },
  { value: "approver", labelKey: "chatbot.quickApprover" },
  { value: "pending", labelKey: "chatbot.quickPending" },
  { value: "workflow", labelKey: "chatbot.quickWorkflow" },
  { value: "attachment", labelKey: "chatbot.quickAttachment" },
  { value: "assign", labelKey: "chatbot.quickAssign" },
  { value: "escalation", labelKey: "chatbot.quickEscalation" },
  { value: "role", labelKey: "chatbot.quickRole" },
  { value: "bulk", labelKey: "chatbot.quickBulk" },
  { value: "reject", labelKey: "chatbot.quickReject" },
  { value: "delegation", labelKey: "chatbot.quickDelegation" },
  { value: "docs", labelKey: "chatbot.quickDocs" },
  { value: "profile", labelKey: "chatbot.quickProfile" },
  { value: "admin", labelKey: "chatbot.quickAdmin" },
  { value: "status", labelKey: "chatbot.quickStatus" },
];

function findReply(input: string, locale: "vi" | "en"): string {
  const lower = input.toLowerCase().trim();
  for (const s of SCENARIOS) {
    if (s.keywords.some((k) => lower.includes(k.toLowerCase()))) {
      return locale === "vi" ? s.replyVi : s.replyEn;
    }
  }
  return locale === "vi"
    ? "Tôi chưa hiểu. Chọn câu hỏi bên dưới hoặc thử: 'Tạo request', 'Ai duyệt?', 'Help'."
    : "I didn't understand. Select a question below or try: 'Create request', 'Who approves?', 'Help'.";
}

function getReplyById(id: string, locale: "vi" | "en"): string {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) return locale === "vi" ? "Không tìm thấy." : "Not found.";
  return locale === "vi" ? s.replyVi : s.replyEn;
}

export function Chatbot() {
  const { locale, t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([]);

  const initMessage = t("chatbot.greeting");
  const displayMessages = messages.length > 0 ? messages : [{ role: "bot" as const, text: initMessage }];

  const sendText = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
      const reply = findReply(trimmed, locale);
      setMessages((prev) => [...prev, { role: "bot", text: reply }]);
    },
    [locale]
  );

  const sendSelect = useCallback(
    (value: string) => {
      const opt = QUICK_OPTION_KEYS.find((o) => o.value === value);
      const label = opt ? t(opt.labelKey) : value;
      const text = label || value;
      setMessages((prev) => [...prev, { role: "user", text }]);
      const reply = getReplyById(value, locale);
      setMessages((prev) => [...prev, { role: "bot", text: reply }]);
    },
    [locale, t]
  );

  const send = useCallback(() => {
    const text = inputRef.current?.value?.trim();
    if (!text) return;
    if (inputRef.current) inputRef.current.value = "";
    sendText(text);
  }, [sendText]);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {open && (
        <Card className="w-[400px] max-w-[calc(100vw-2rem)] overflow-hidden border-2 border-primary/20 shadow-xl animate-slide-in-right font-sans">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b bg-primary/5 pb-3">
            <span className="font-semibold text-primary">{t("chatbot.title")}</span>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              ✕
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <div className="max-h-[280px] space-y-2 overflow-y-auto">
              {displayMessages.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-lg px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "ml-10 bg-primary text-primary-foreground"
                      : "mr-10 bg-muted"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <Select onValueChange={sendSelect}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("chatbot.quickSelect")} />
                </SelectTrigger>
                <SelectContent>
                  {QUICK_OPTION_KEYS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {t(o.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  placeholder={t("chatbot.placeholder")}
                  defaultValue=""
                  onKeyDown={(e) => e.key === "Enter" && send()}
                />
                <Button size="sm" onClick={send}>
                  {t("chatbot.send")}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      <Button
        size="lg"
        className="h-14 w-14 rounded-full bg-primary shadow-lg shadow-primary/30 transition hover:scale-105 hover:shadow-xl"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open chatbot"
        data-tour="chatbot"
      >
        💬
      </Button>
    </div>
  );
}
