// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// Bản đồ án cho testnet/local, chưa được kiểm toán.
contract RideEscrow {
    enum DriverStatus { None, Pending, Approved, Rejected }
    enum Vehicle { Bike, BikePlus, Car4, Car4Plus, Car4Premium, Car7, Car7Premium }
    enum CaseStatus { Open, Handling, Closed }
    enum Status { None, Requested, Accepted, Arrived, InProgress, Finished, Disputed, Completed, Cancelled, Resolved }

    struct Driver {
        DriverStatus status;
        Vehicle vehicle;
        bytes32 docHash;    // hash hồ sơ, giấy tờ gốc lưu off-chain
    }

    struct Ride {
        address passenger;
        address driver;
        uint256 fare;
        uint256 cancelFee;  // chốt lúc đặt
        uint256 window;     // chốt lúc đặt
        uint256 finishedAt;
        bytes32 tripHash;
        uint32 meters;
        uint32 mins;
        Vehicle vehicle;
        Status status;
        uint64 createdAt;   // phục vụ thống kê ở web admin
        uint64 updatedAt;
        uint256 toDriver;   // số tiền đã chuyển cho tài xế khi chuyến đóng
    }

    struct DriverInfo {
        address wallet;
        DriverStatus status;
        Vehicle vehicle;
        bytes32 docHash;
        uint256 ratingSum;
        uint256 ratingCount;
    }

    struct Complaint {
        uint256 rideId;
        address filer;
        uint8 category;
        CaseStatus status;
        uint64 createdAt;
        string detail;
        string resolution;
    }

    struct Emergency {
        uint256 rideId;
        address reporter;
        uint8 category;
        CaseStatus status;
        uint64 createdAt;
        string location;
        string note;
    }

    address public immutable admin;

    uint256 public baseFare = 0.0005 ether;
    uint256 public perKm = 0.0002 ether;
    uint256 public perMinute = 0.00005 ether;
    uint256 public surcharge;
    uint256 public cancelFeePercent = 10;
    uint256 public confirmWindow = 1 hours;
    uint256[7] public multiplier = [100, 130, 200, 240, 300, 250, 350]; // % theo loại xe

    uint256 public rideCount;
    uint256 public completedCount;
    uint256 public totalVolume;

    uint256 public treasury;     // ngân quỹ doanh nghiệp, tách riêng khỏi cước của khách
    uint256 public escrowLocked; // cước các chuyến chưa đóng
    address[] private driverList;
    Complaint[] private _complaints;
    Emergency[] private _emergencies;

    mapping(address => Driver) public drivers;
    mapping(uint256 => Ride) private rides;
    mapping(address => uint256) public activeAsPassenger;
    mapping(address => uint256) public activeAsDriver;
    mapping(address => uint256) public balances;
    mapping(address => uint256) public ratingSum;
    mapping(address => uint256) public ratingCount;
    mapping(uint256 => mapping(address => bool)) public hasRated;

    event DriverUpdated(address indexed driver, DriverStatus status);
    event RideUpdated(uint256 indexed id, Status status);
    event Rated(uint256 indexed id, address indexed target, uint8 stars);
    event Withdrawn(address indexed user, uint256 amount);
    event ConfigUpdated();
    event ComplaintFiled(uint256 indexed id, uint256 indexed rideId, address indexed filer, uint8 category);
    event ComplaintUpdated(uint256 indexed id, CaseStatus status);
    event EmergencyRaised(uint256 indexed id, uint256 indexed rideId, address indexed reporter, uint8 category);
    event EmergencyUpdated(uint256 indexed id, CaseStatus status);
    event TreasuryFunded(address indexed from, uint256 amount);
    event TreasuryWithdrawn(address indexed to, uint256 amount);
    event RewardPaid(address indexed to, uint256 amount, string reason);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Admin only");
        _;
    }

    constructor() {
        admin = msg.sender;
        _complaints.push();  // id bắt đầu từ 1
        _emergencies.push();
    }

    /// ETH gửi thẳng vào hợp đồng được tính vào ngân quỹ doanh nghiệp.
    receive() external payable {
        treasury += msg.value;
        emit TreasuryFunded(msg.sender, msg.value);
    }

    // ---------- Tài xế ----------
    function registerDriver(Vehicle vehicle, bytes32 docHash) external {
        DriverStatus s = drivers[msg.sender].status;
        require(s == DriverStatus.None || s == DriverStatus.Rejected, "Already registered");
        if (s == DriverStatus.None) driverList.push(msg.sender);
        drivers[msg.sender] = Driver(DriverStatus.Pending, vehicle, docHash);
        emit DriverUpdated(msg.sender, DriverStatus.Pending);
    }

    /// ok = false: từ chối hoặc thu hồi quyền
    function reviewDriver(address driver, bool ok) external onlyAdmin {
        require(drivers[driver].status != DriverStatus.None, "Not registered");
        DriverStatus s = ok ? DriverStatus.Approved : DriverStatus.Rejected;
        drivers[driver].status = s;
        emit DriverUpdated(driver, s);
    }

    // ---------- Giá ----------
    function quote(Vehicle vehicle, uint32 meters, uint32 mins) public view returns (uint256) {
        uint256 raw = baseFare + perKm * meters / 1000 + perMinute * mins + surcharge;
        return raw * multiplier[uint256(vehicle)] / 100;
    }

    function setPricing(uint256 _base, uint256 _perKm, uint256 _perMinute, uint256 _surcharge) external onlyAdmin {
        (baseFare, perKm, perMinute, surcharge) = (_base, _perKm, _perMinute, _surcharge);
        emit ConfigUpdated();
    }

    function setMultiplier(Vehicle vehicle, uint256 percent) external onlyAdmin {
        require(percent > 0, "Must be > 0");
        multiplier[uint256(vehicle)] = percent;
        emit ConfigUpdated();
    }

    function setRules(uint256 feePercent, uint256 window) external onlyAdmin {
        require(feePercent <= 30 && window >= 1 minutes && window <= 7 days, "Out of range");
        (cancelFeePercent, confirmWindow) = (feePercent, window);
        emit ConfigUpdated();
    }

    // ---------- Chuyến đi ----------
    function getRide(uint256 id) external view returns (Ride memory) {
        return rides[id];
    }

    function requestRide(Vehicle vehicle, bytes32 tripHash, uint32 meters, uint32 mins) external payable returns (uint256 id) {
        require(activeAsPassenger[msg.sender] == 0, "You have an active ride");
        require(meters > 0, "Distance is 0");
        uint256 fare = quote(vehicle, meters, mins);
        require(fare > 0 && msg.value == fare, "Wrong fare amount");
        id = ++rideCount;
        rides[id] = Ride(msg.sender, address(0), fare, fare * cancelFeePercent / 100,
            confirmWindow, 0, tripHash, meters, mins, vehicle, Status.Requested,
            uint64(block.timestamp), uint64(block.timestamp), 0);
        escrowLocked += fare;
        activeAsPassenger[msg.sender] = id;
        emit RideUpdated(id, Status.Requested);
    }

    function acceptRide(uint256 id) external {
        Ride storage r = rides[id];
        Driver storage d = drivers[msg.sender];
        require(r.status == Status.Requested, "Ride not available");
        require(d.status == DriverStatus.Approved, "Driver not approved");
        require(d.vehicle == r.vehicle, "Wrong vehicle type");
        require(msg.sender != r.passenger, "This is your own ride");
        require(activeAsDriver[msg.sender] == 0, "You have an active ride");
        r.driver = msg.sender;
        activeAsDriver[msg.sender] = id;
        _set(id, Status.Accepted);
    }

    function markArrived(uint256 id) external {
        require(msg.sender == rides[id].driver && rides[id].status == Status.Accepted, "Not allowed");
        _set(id, Status.Arrived);
    }

    /// Khách xác nhận đã lên xe
    function startRide(uint256 id) external {
        require(msg.sender == rides[id].passenger && rides[id].status == Status.Arrived, "Not allowed");
        _set(id, Status.InProgress);
    }

    function finishRide(uint256 id) external {
        Ride storage r = rides[id];
        require(msg.sender == r.driver && r.status == Status.InProgress, "Not allowed");
        r.finishedAt = block.timestamp;
        _set(id, Status.Finished);
    }

    /// Khách xác nhận, hoặc tài xế nhận tiền khi quá hạn
    function release(uint256 id) external {
        Ride storage r = rides[id];
        require(r.status == Status.Finished, "Ride not finished");
        require(
            msg.sender == r.passenger ||
            (msg.sender == r.driver && block.timestamp >= r.finishedAt + r.window),
            "Cannot claim yet"
        );
        completedCount++;
        totalVolume += r.fare;
        _close(id, r.fare, Status.Completed);
    }

    function cancel(uint256 id) external {
        Ride storage r = rides[id];
        Status s = r.status;
        require(s == Status.Requested || s == Status.Accepted || s == Status.Arrived, "Cannot cancel");
        require(msg.sender == r.passenger || msg.sender == r.driver, "Not your ride");
        uint256 fee = (msg.sender == r.passenger && s == Status.Arrived) ? r.cancelFee : 0;
        _close(id, fee, Status.Cancelled);
    }

    function dispute(uint256 id) external {
        Ride storage r = rides[id];
        require(msg.sender == r.passenger || msg.sender == r.driver, "Not your ride");
        require(
            r.status == Status.Arrived || r.status == Status.InProgress ||
            (r.status == Status.Finished && block.timestamp < r.finishedAt + r.window),
            "Cannot dispute"
        );
        _set(id, Status.Disputed);
    }

    function resolve(uint256 id, bool payDriver) external onlyAdmin {
        Ride storage r = rides[id];
        require(r.status == Status.Disputed, "No dispute");
        _close(id, payDriver ? r.fare : 0, Status.Resolved);
    }

    function rate(uint256 id, uint8 stars) external {
        Ride storage r = rides[id];
        require(r.status == Status.Completed, "Ride not completed");
        require(msg.sender == r.passenger || msg.sender == r.driver, "Not your ride");
        require(!hasRated[id][msg.sender] && stars >= 1 && stars <= 5, "Not allowed");
        hasRated[id][msg.sender] = true;
        address target = msg.sender == r.passenger ? r.driver : r.passenger;
        ratingSum[target] += stars;
        ratingCount[target]++;
        emit Rated(id, target, stars);
    }

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "Nothing to withdraw");
        balances[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Withdraw failed");
        emit Withdrawn(msg.sender, amount);
    }

    // ---------- Khiếu nại ----------
    /// Khách hoặc tài xế của chuyến gửi khiếu nại (category do web quy ước). Muốn đóng băng tiền thì gọi thêm dispute().
    function fileComplaint(uint256 rideId, uint8 category, string calldata detail) external returns (uint256 id) {
        Ride storage r = rides[rideId];
        require(rideId > 0 && rideId <= rideCount, "No ride");
        require(msg.sender == r.passenger || msg.sender == r.driver, "Not your ride");
        id = _complaints.length;
        _complaints.push(Complaint(rideId, msg.sender, category, CaseStatus.Open, uint64(block.timestamp), detail, ""));
        emit ComplaintFiled(id, rideId, msg.sender, category);
    }

    function handleComplaint(uint256 id) external onlyAdmin {
        require(id > 0 && id < _complaints.length, "No complaint");
        require(_complaints[id].status == CaseStatus.Open, "Not open");
        _complaints[id].status = CaseStatus.Handling;
        emit ComplaintUpdated(id, CaseStatus.Handling);
    }

    function closeComplaint(uint256 id, string calldata resolution) external onlyAdmin {
        require(id > 0 && id < _complaints.length, "No complaint");
        require(_complaints[id].status != CaseStatus.Closed, "Already closed");
        _complaints[id].status = CaseStatus.Closed;
        _complaints[id].resolution = resolution;
        emit ComplaintUpdated(id, CaseStatus.Closed);
    }

    // ---------- Khẩn cấp (SOS) ----------
    function raiseEmergency(uint256 rideId, uint8 category, string calldata location) external returns (uint256 id) {
        Ride storage r = rides[rideId];
        require(rideId > 0 && rideId <= rideCount, "No ride");
        require(msg.sender == r.passenger || msg.sender == r.driver, "Not your ride");
        require(r.status >= Status.Accepted && r.status <= Status.Disputed, "Ride not active");
        id = _emergencies.length;
        _emergencies.push(Emergency(rideId, msg.sender, category, CaseStatus.Open, uint64(block.timestamp), location, ""));
        emit EmergencyRaised(id, rideId, msg.sender, category);
    }

    function updateEmergency(uint256 id, bool close, string calldata note) external onlyAdmin {
        require(id > 0 && id < _emergencies.length, "No emergency");
        require(_emergencies[id].status != CaseStatus.Closed, "Already closed");
        CaseStatus s = close ? CaseStatus.Closed : CaseStatus.Handling;
        _emergencies[id].status = s;
        _emergencies[id].note = note;
        emit EmergencyUpdated(id, s);
    }

    // ---------- Ngân quỹ doanh nghiệp (chỉ admin) ----------
    /// Rút ngân quỹ. Không thể đụng vào cước đang giữ hay tiền chờ rút của người dùng.
    function withdrawTreasury(address payable to, uint256 amount) external onlyAdmin {
        require(amount > 0 && amount <= treasury, "Exceeds treasury");
        treasury -= amount;
        (bool ok, ) = to.call{value: amount}("");
        require(ok, "Transfer failed");
        emit TreasuryWithdrawn(to, amount);
    }

    /// Chi thưởng / hoa hồng / bồi thường cho khách hoặc tài xế; người nhận tự rút bằng withdraw().
    function payReward(address to, uint256 amount, string calldata reason) external onlyAdmin {
        require(amount > 0 && amount <= treasury, "Exceeds treasury");
        treasury -= amount;
        balances[to] += amount;
        emit RewardPaid(to, amount, reason);
    }

    // ---------- Đọc dữ liệu cho web admin ----------
    function driverCount() external view returns (uint256) { return driverList.length; }
    function complaintCount() external view returns (uint256) { return _complaints.length - 1; }
    function emergencyCount() external view returns (uint256) { return _emergencies.length - 1; }

    function getDrivers(uint256 from, uint256 count) external view returns (DriverInfo[] memory out) {
        uint256 n = _clamp(from, count, driverList.length);
        out = new DriverInfo[](n);
        for (uint256 i; i < n; i++) {
            address a = driverList[from + i];
            Driver storage d = drivers[a];
            out[i] = DriverInfo(a, d.status, d.vehicle, d.docHash, ratingSum[a], ratingCount[a]);
        }
    }
    /// id chuyến = from + vị trí trong mảng trả về (id bắt đầu từ 1)
    function getRides(uint256 from, uint256 count) external view returns (Ride[] memory out) {
        uint256 n = _clamp(from, count, rideCount + 1);
        out = new Ride[](n);
        for (uint256 i; i < n; i++) out[i] = rides[from + i];
    }
    function getComplaints(uint256 from, uint256 count) external view returns (Complaint[] memory out) {
        uint256 n = _clamp(from, count, _complaints.length);
        out = new Complaint[](n);
        for (uint256 i; i < n; i++) out[i] = _complaints[from + i];
    }
    function getEmergencies(uint256 from, uint256 count) external view returns (Emergency[] memory out) {
        uint256 n = _clamp(from, count, _emergencies.length);
        out = new Emergency[](n);
        for (uint256 i; i < n; i++) out[i] = _emergencies[from + i];
    }
    function _clamp(uint256 from, uint256 count, uint256 len) private pure returns (uint256) {
        if (from >= len) return 0;
        return from + count > len ? len - from : count;
    }

    function _close(uint256 id, uint256 toDriver, Status s) private {
        Ride storage r = rides[id];
        if (toDriver > 0) balances[r.driver] += toDriver;
        balances[r.passenger] += r.fare - toDriver;
        r.toDriver = toDriver;
        escrowLocked -= r.fare;
        activeAsPassenger[r.passenger] = 0;
        if (r.driver != address(0)) activeAsDriver[r.driver] = 0;
        _set(id, s);
    }

    function _set(uint256 id, Status s) private {
        rides[id].status = s;
        rides[id].updatedAt = uint64(block.timestamp);
        emit RideUpdated(id, s);
    }
}
