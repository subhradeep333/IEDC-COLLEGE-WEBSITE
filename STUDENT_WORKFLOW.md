# IEDC Hardware Lab — Student Workflow

```mermaid
flowchart TD
    Start(["Visit IEDC Hardware Lab"]) --> AuthCheck{"Registered Student Account?"}
    AuthCheck -- "No" --> SignUp["Register or Sign In\n(signup.html / login.html - Student Tab)"]
    SignUp --> ProfileSetup["Update Profile & Upload College ID\n(profile.html?tab=settings)"]
    ProfileSetup --> SaveProfile["Click 'Save Profile Changes'\nSyncs to Firestore (users + memberDirectory)"]
    SaveProfile --> WaitID{"College ID Verified?"}
    WaitID -- "Pending / Rejected" --> ProfileSetup
    WaitID -- "Verified" --> LabPortal

    AuthCheck -- "Yes" --> LabPortal["Open Submission Console\n(lab.html#submit)"]
    LabPortal --> Step1{"Step 01: Select Project Type"}

    Step1 -- "Option 1: Regular Project" --> Reg2["Step 02: Project Details\nTitle, Category, Stage, Year, Summary, Description"]
    Reg2 --> Reg3["Step 03: Team & Leader\nLeader, Dept, Batch, Mentor, Tagged Teammates"]
    Reg3 --> Reg4["Step 04: Tech & Media\nTechnologies, Components, Demo/Repo Links,\nProject Photos & Bench Evidence"]
    Reg4 --> Step5

    Step1 -- "Option 2: Commercialized Project" --> Com2["Step 02 - Section 1: Project Inputs\nTitle, Category, Stage, Year, Summary, Description,\nTechnologies, Repo Link & Project Photos"]
    Com2 --> Com3["Step 03 - Section 1: Team & Leader\nLeader, Dept, Batch, Mentor, Tagged Teammates"]
    Com3 --> Com4["Step 04 - Section 2: Product Details\nProduct Name, Category, Specs, Pricing: On Request,\nCustomization, Request Option, Demo Video & Product Photos"]
    Com4 --> Step5

    Step5["Step 05: Review & Submit\nVerify Details & Confirm Accuracy"] --> SaveDB["Save to Cloud Firestore\n(projects/{slug} - Status: Pending Review)"]
    SaveDB --> Track["Track Status in Profile or Dossier\n(profile.html?tab=submissions / project.html)"]

    Track --> ReviewResult{"Admin / Faculty Decision"}
    ReviewResult -- "Pending Review / Rejected" --> Resubmit{"Re-submit Action"}
    Resubmit -- "Quick Re-submit" --> SaveDB
    Resubmit -- "Edit & Re-submit" --> LabPortal

    ReviewResult -- "Approved" --> LiveShowcase["Published to Showcase\n(index.html#works & project.html)"]
    LiveShowcase --> IsCommercial{"Commercialized Project?"}
    IsCommercial -- "Yes" --> ProductsPage["Listed on Marketplace (On Request)\n(products.html)"]
    IsCommercial -- "No" --> End(["Workflow Complete"])
    ProductsPage --> End
```
