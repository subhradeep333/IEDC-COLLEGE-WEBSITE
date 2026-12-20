# IEDC Hardware Lab — Faculty Workflow

```mermaid
flowchart TD
    Start(["Visit IEDC Hardware Lab"]) --> AuthCheck{"Signed In as Faculty?"}
    AuthCheck -- "No" --> FacultyAuth["Register or Sign In with Institutional Email\n(signup.html?role=faculty / login.html?role=faculty)"]
    FacultyAuth --> DomainCheck{"Official College Domain?\n(@iem.edu.in / @uem.edu.in)"}
    DomainCheck -- "Personal Email" --> RejectedAuth["Rejected - Institutional Email Required"]
    DomainCheck -- "Valid Faculty Email" --> PendingApproval["Synced to Firestore (users/{uid})\nAwaiting Developer Admin Approval"]
    PendingApproval --> ApprovedCheck{"Approved by Developer Admin?"}
    ApprovedCheck -- "No" --> PendingApproval
    ApprovedCheck -- "Yes" --> FacultyReady

    AuthCheck -- "Yes" --> FacultyReady["Faculty Account Active"]
    FacultyReady --> ProfileMgmt["Manage Faculty Profile\n(profile.html?tab=settings)\nPhoto, Dept, Bio, GitHub/LinkedIn"]
    FacultyReady --> AdminConsole["Open Review & Control Console\n(admin.html)"]

    AdminConsole --> TabChoice{"Select Console Workflow"}

    TabChoice -- "Student ID Reviews" --> InspectID["Inspect Student Roll No. & ID Card Image"]
    InspectID --> AddNote["Optional: Add Coordinator Note"]
    AddNote --> IDDecision{"Verify Student ID?"}
    IDDecision -- "Approve & Verify" --> VerifiedID["Student Cleared ('Verified' in Firestore)"]
    IDDecision -- "Reject" --> RejectedID["Student Prompted to Re-upload ID"]

    TabChoice -- "Projects & Products" --> InspectProject["Review Regular & Commercialized Submissions\n(Details, Tech, Team, Images, Product Specs)"]
    InspectProject --> ProjDecision{"Approval Decision"}
    ProjDecision -- "Approve / Publish" --> Published["Live on index.html#works\n(+ products.html if Commercialized)"]
    ProjDecision -- "Reject" --> StudentResubmit["Returned to Student\n(Student can Edit & Re-submit)"]
    ProjDecision -- "Pending / Delete" --> QueueUpdated["Queue Updated in Firestore"]

    TabChoice -- "Orders / Requests" --> ManageOrders["Review Buyer Product Requests\n(On Request - No Online Payment)"]
    ManageOrders --> OrderStatus["Update Status:\nPending / Confirmed / Dispatched / Cancelled"]

    TabChoice -- "Site Controls" --> SiteControls["Set Homepage Spotlight (featuredSlug)\n& Selected Builds (selectedSlugs)"]
    SiteControls --> LiveSite["Updates Live via Firestore (siteSettings/global)"]

    AdminConsole -. "Submission Policy" .-> PolicyNote["Note: lab.html#submit is restricted\nto Registered Student Accounts only"]
```
