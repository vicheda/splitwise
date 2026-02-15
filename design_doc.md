# Design Doc
**Authors:** Raymond Gu, Darian Liang, Vicheda Narith, Maanvi Sarwadi, Isabella (Chisa) Yan <br>
**Class:** COMP_SCI 303 <br>
**Project:** Final Project <br>

## Architecture Overview

### | Problem Framing
For milestone 1, we decided to simplify the problem in order to focus on implementing basic features. The architecture we used is shown below: <br>

<img src="documentation_files/milestone_1/Diagram_1.png" width=700><br>

Here are some assumptions we made to simplify the problem:

- **Users claim entire items**: Allowing users to claim portions of items requires a lot of checks (like keeping track of portion claimed) and complicated scenarios (calculating tax/tip porportion with partial claims). To simplify this problem, we've decided to only allow users to claim entire objects for this milestone.

- **Receipt is not parsed**: We currently do not parse the receipt and expect the items to be directly given. Future iterations will included receipt parsing.

- **No authorization**: We currently do not include authorization to switch between users.

- **Group leader pays**: We expect the group leader to be the one that paid for the receipt.

### | Boundaries & Responsibilities
The responsibilities of each component of the app is shown below: <br>

<img src="documentation_files/milestone_1/Diagram_2.png" width=700><br>

## Data Model (Schema)

### | User Type
The `User` 

## API Design

## Failure Scenarios


